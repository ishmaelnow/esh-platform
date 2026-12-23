// Env-free production snapshot and intercepted synthetic Auth/data. No provider or database writes.
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const net = require("node:net");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { chromium, expect } = require("@playwright/test");
const root = path.resolve(__dirname, "../..");
const port = 3037;
const local = `http://127.0.0.1:${port}`;
const publicOrigin = "https://community.eshapp.com";
const memberOrigin = "https://app.community.eshapp.com";
const backend = "https://community-entry-test.invalid";
const tenant = "00000000-0000-0000-0000-000000000001";
const next = require.resolve("next/dist/bin/next");
const env = {};
for (const key of [
  "PATH",
  "Path",
  "SystemRoot",
  "SYSTEMROOT",
  "WINDIR",
  "COMSPEC",
  "ComSpec",
  "TEMP",
  "TMP",
  "USERPROFILE",
  "APPDATA",
  "LOCALAPPDATA",
  "PATHEXT",
])
  if (process.env[key]) env[key] = process.env[key];
Object.assign(env, {
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_SUPABASE_URL: backend,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "TEST-PUBLIC-KEY",
});

function snapshot() {
  fs.mkdirSync(path.join(root, ".cache"), { recursive: true });
  const target = fs.mkdtempSync(path.join(root, ".cache/community-entry-check-"));
  for (const item of [
    "src",
    "public",
    "package.json",
    "tsconfig.json",
    "next-env.d.ts",
    "next.config.ts",
  ])
    if (fs.existsSync(path.join(root, "apps/community", item)))
      fs.cpSync(path.join(root, "apps/community", item), path.join(target, item), {
        recursive: true,
        filter: (file) => !path.basename(file).startsWith(".env"),
      });
  fs.symlinkSync(
    path.join(root, "apps/community/node_modules"),
    path.join(target, "node_modules"),
    "junction",
  );
  const config = JSON.parse(fs.readFileSync(path.join(target, "tsconfig.json"), "utf8"));
  config.extends = path.join(root, "tsconfig.base.json");
  config.compilerOptions.baseUrl = target;
  config.compilerOptions.paths = { "@/*": ["src/*"] };
  fs.writeFileSync(path.join(target, "tsconfig.json"), JSON.stringify(config));
  fs.writeFileSync(
    path.join(target, "eslint.config.mjs"),
    `import base from ${JSON.stringify(pathToFileURL(path.join(root, "eslint.config.mjs")).href)};
import nextPlugin from '@next/eslint-plugin-next';
export default [...base,{files:['src/**/*.{ts,tsx}'],plugins:{'@next/next':nextPlugin},rules:{...nextPlugin.configs.recommended.rules,...nextPlugin.configs['core-web-vitals'].rules}}];\n`,
  );
  return target;
}

async function build(cwd) {
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [next, "build"], {
      cwd,
      env,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    for (const stream of [child.stdout, child.stderr])
      stream.on("data", (data) => {
        output = (output + data).slice(-9000);
      });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0 ? resolve() : reject(Error(`Snapshot build failed: ${output}`)),
    );
  });
}

const syntheticSession = () => ({
  access_token: "TEST",
  refresh_token: "TEST",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: {
    id: "00000000-0000-0000-0000-000000000002",
    email: "member@example.invalid",
    aud: "authenticated",
  },
});

async function main() {
  let server, browser;
  try {
    await new Promise((resolve, reject) => {
      const probe = net.connect({ host: "127.0.0.1", port });
      probe.once("connect", () => {
        probe.destroy();
        reject(Error(`Port ${port} is occupied; refusing to reuse it.`));
      });
      probe.once("error", (error) => (error.code === "ECONNREFUSED" ? resolve() : reject(error)));
    });
    const cwd = snapshot();
    await build(cwd);
    console.log("PASS: env-free Community production build.");
    server = spawn(
      process.execPath,
      [next, "start", "--hostname", "127.0.0.1", "--port", String(port)],
      { cwd, env, windowsHide: true, stdio: "ignore" },
    );
    let ready = false;
    for (let i = 0; i < 80; i++) {
      if (server.exitCode !== null) throw Error("Snapshot server exited.");
      try {
        if ((await fetch(local)).ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    if (!ready) throw Error("Snapshot server not ready.");
    browser = await chromium.launch();
    const failures = [];

    async function fixture({ signedIn = false, allowed = true, native = false } = {}) {
      const context = await browser.newContext({
        serviceWorkers: "block",
        viewport: { width: 414, height: 896 },
      });
      const calls = [];
      const state = { otpError: false, entryDenied: false };
      await context.addInitScript(
        ({ signedIn, session, native }) => {
          if (signedIn) localStorage.setItem("esh-community-auth", JSON.stringify(session));
          if (native) {
            window.CapacitorCustomPlatform = { name: "android" };
            window.Capacitor = {
              PluginHeaders: [
                {
                  name: "App",
                  methods: [
                    { name: "getLaunchUrl", rtype: "promise" },
                    { name: "addListener", rtype: "callback" },
                    { name: "removeListener", rtype: "promise" },
                  ],
                },
              ],
              nativePromise: async () => ({}),
              nativeCallback: () => "test-listener",
            };
          }
        },
        { signedIn, session: syntheticSession(), native },
      );
      // Never contact either production origin: serve its browser URL from our local snapshot.
      await context.route("**/*", async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if ([publicOrigin, memberOrigin, local].includes(url.origin)) {
          if (url.pathname.startsWith("/api/")) {
            failures.push(`Unexpected app API: ${url.pathname}`);
            return route.abort();
          }
          const response = await route.fetch({
            url: `${local}${url.pathname}${url.search}`,
            maxRedirects: 0,
          });
          return route.fulfill({ response });
        }
        if (url.origin !== backend) {
          failures.push(`Unexpected external host: ${url.hostname}`);
          return route.abort();
        }
        calls.push({ path: url.pathname, search: url.searchParams, body: request.postDataJSON() });
        if (url.pathname === "/auth/v1/otp")
          return route.fulfill(
            state.otpError
              ? {
                  status: 429,
                  json: { msg: "TEST email request failed", code: "over_email_send_rate_limit" },
                }
              : { json: {} },
          );
        if (url.pathname === "/auth/v1/token") return route.fulfill({ json: syntheticSession() });
        if (url.pathname === "/auth/v1/logout") return route.fulfill({ status: 204 });
        if (url.pathname === "/auth/v1/user")
          return route.fulfill({ json: syntheticSession().user });
        if (url.pathname.endsWith("/my_workspace_access"))
          return route.fulfill({
            json: allowed
              ? [{ workspace_key: "community", tenant_id: tenant, role_keys: ["community_member"] }]
              : [
                  {
                    workspace_key: "transportation",
                    tenant_id: tenant,
                    role_keys: ["transportation_admin"],
                  },
                ],
          });
        if (url.pathname.endsWith("/tenant_configurations"))
          return route.fulfill({ json: [{ tenant_id: tenant, display_name: "TEST Community" }] });
        if (url.pathname.endsWith("/enter_my_product_session"))
          return route.fulfill(
            state.entryDenied
              ? { status: 403, json: { message: "TEST product entry denied", code: "42501" } }
              : { json: {} },
          );
        if (url.pathname.endsWith("/leave_my_product_session"))
          return route.fulfill({ json: true });
        if (url.pathname.endsWith("/community_public_directory_snapshot"))
          return route.fulfill({ json: [{ tenant_id: tenant, display_name: "TEST Community" }] });
        if (url.pathname.endsWith("/community_feed_snapshot"))
          return route.fulfill({ json: { items: [] } });
        if (url.pathname.endsWith("/my_community_safety_snapshot"))
          return route.fulfill({ json: { blocked: [], muted: [] } });
        if (url.pathname.endsWith("/community_service_directory_snapshot"))
          return route.fulfill({ json: [] });
        if (url.pathname.endsWith("/community_profile_snapshot"))
          return route.fulfill({ json: { profile: null, items: [] } });
        failures.push(`Unhandled fixture request: ${url.pathname}`);
        return route.abort();
      });
      const page = await context.newPage();
      page.on("pageerror", (error) => failures.push(error.message));
      return { context, page, calls, state };
    }

    const visitor = await fixture({ signedIn: true });
    await visitor.page.goto(publicOrigin);
    await expect(
      visitor.page.getByRole("heading", { name: "Your local network, made human." }),
    ).toBeVisible();
    await expect(visitor.page.getByRole("heading", { name: "Member sign in" })).toHaveCount(0);
    await expect(
      visitor.page.getByText("No public updates have been published yet."),
    ).toBeVisible();
    for (const width of [320, 414, 1280]) {
      await visitor.page.setViewportSize({ width, height: 900 });
      assert.ok(
        await visitor.page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
        `Public overflow at ${width}`,
      );
    }
    assert.equal(
      visitor.calls.filter((call) => call.path.endsWith("/my_workspace_access")).length,
      0,
      "Public surface must not run member admission, even with cached Auth.",
    );
    await visitor.page.getByRole("link", { name: "Sign in", exact: true }).click();
    await expect(visitor.page.getByRole("heading", { name: "Your Communities" })).toBeVisible();
    assert.equal(new URL(visitor.page.url()).origin, memberOrigin);
    await visitor.context.unrouteAll({ behavior: "wait" });
    await visitor.context.close();
    console.log(
      "PASS: public design, responsive widths, no public member admission, and Sign in navigation.",
    );

    const member = await fixture();
    await member.page.goto(memberOrigin);
    await expect(member.page.getByRole("heading", { name: "Member sign in" })).toBeVisible();
    await expect(member.page.getByRole("navigation", { name: "Community navigation" })).toHaveCount(
      0,
    );
    await expect(member.page.getByRole("heading", { name: "Request membership" })).toHaveCount(0);
    await expect(
      member.page.getByRole("link", { name: "Browse Community or request membership" }),
    ).toHaveAttribute("href", `${publicOrigin}/`);
    for (const width of [320, 414, 1280]) {
      await member.page.setViewportSize({ width, height: 900 });
      assert.ok(
        await member.page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
        `Member overflow at ${width}`,
      );
    }
    await member.page.getByLabel("Email", { exact: true }).fill("member@example.invalid");
    await member.page.getByRole("button", { name: "Email me a secure link" }).click();
    const confirmation = member.page.getByText(
      "Check your email and open the newest secure sign-in link once.",
      { exact: true },
    );
    await expect(confirmation).toHaveCount(1);
    await expect(confirmation).toHaveClass("notice");
    const otp = member.calls.find((call) => call.path === "/auth/v1/otp");
    assert.equal(otp.search.get("redirect_to"), `${memberOrigin}/auth/callback`);
    assert.equal(otp.body.create_user, false);
    member.state.otpError = true;
    await member.page.getByRole("button", { name: "Email me a secure link" }).click();
    await expect(member.page.getByText("TEST email request failed", { exact: true })).toHaveClass(
      "error",
    );
    await expect(member.page.getByRole("button", { name: "Email me a secure link" })).toBeEnabled();
    await member.page.goto(`${memberOrigin}/auth/callback?code=TEST-CODE`);
    await expect(member.page.getByRole("heading", { name: "Your Communities" })).toBeVisible();
    assert.equal(
      member.calls.filter((call) => call.path.endsWith("/enter_my_product_session")).length,
      0,
    );
    member.state.entryDenied = true;
    await member.page.getByRole("button", { name: "Enter Community", exact: true }).click();
    await expect(
      member.page.getByText("Unable to enter Community.", { exact: true }),
    ).toBeVisible();
    await expect(
      member.page.getByRole("heading", { name: "Share with your community" }),
    ).toHaveCount(0);
    member.state.entryDenied = false;
    await member.page.getByRole("button", { name: "Enter Community", exact: true }).click();
    await expect(
      member.page.getByRole("heading", { name: "Share with your community" }),
    ).toBeVisible();
    await member.page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(member.page.getByRole("heading", { name: "Member sign in" })).toBeVisible();
    await expect(
      member.page.getByRole("heading", { name: "Share with your community" }),
    ).toHaveCount(0);
    await member.page.goto(
      `${memberOrigin}/auth/callback?error=access_denied&error_description=TEST-expired-link`,
    );
    await expect(
      member.page.getByRole("alert").filter({ hasText: "TEST-expired-link" }),
    ).toHaveText("TEST-expired-link");
    await member.context.unrouteAll({ behavior: "wait" });
    await member.context.close();
    console.log(
      "PASS: member sign-in, one success notice, email failure recovery, web callback, explicit entry/denial and sign-out.",
    );

    const denied = await fixture({ signedIn: true, allowed: false });
    await denied.page.goto(memberOrigin);
    await expect(
      denied.page.getByText("This account does not have access to ESH Community.", { exact: true }),
    ).toBeVisible();
    await expect(denied.page.getByRole("heading", { name: "Your Communities" })).toHaveCount(0);
    assert.equal(
      denied.calls.filter((call) => call.path.endsWith("/community_feed_snapshot")).length,
      0,
    );
    await expect
      .poll(() => denied.page.evaluate(() => localStorage.getItem("esh-community-auth")))
      .toBeNull();
    await denied.context.unrouteAll({ behavior: "wait" });
    await denied.context.close();

    const native = await fixture({ native: true });
    await native.page.goto(memberOrigin);
    await expect(native.page.getByRole("heading", { name: "Member sign in" })).toBeVisible();
    await native.page.getByLabel("Email", { exact: true }).fill("member@example.invalid");
    await native.page.getByRole("button", { name: "Email me a secure link" }).click();
    await expect(
      native.page.getByText("Check your email and open the newest secure sign-in link once.", {
        exact: true,
      }),
    ).toBeVisible();
    assert.equal(
      native.calls.find((call) => call.path === "/auth/v1/otp").search.get("redirect_to"),
      "com.esh.community://auth/callback",
    );
    await native.context.unrouteAll({ behavior: "wait" });
    await native.context.close();
    assert.deepEqual(failures, []);
    console.log(
      "PASS: unrelated-product denial/local session clearing, simulated native callback destination, and no page errors or live requests.",
    );
  } finally {
    if (browser) {
      for (const context of browser.contexts()) await context.unrouteAll({ behavior: "wait" });
      await browser.close();
    }
    if (server) server.kill();
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
