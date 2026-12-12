// Env-free source snapshots, intercepted TEST accounts only. No hosted traffic or database writes.
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawn } = require("node:child_process");
const net = require("node:net");
const { chromium, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "../.."),
  tenant = "00000000-0000-0000-0000-000000000001";
const driverId = "00000000-0000-0000-0000-000000000030",
  vehicleId = "00000000-0000-0000-0000-000000000040";
const baseEnv = {};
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
  if (process.env[key]) baseEnv[key] = process.env[key];
const workspace = fs.mkdtempSync(path.join(root, ".cache/school-assignment-check-"));
const servers = [];
function snapshot(name) {
  const target = path.join(workspace, name);
  fs.mkdirSync(target);
  for (const item of [
    "src",
    "public",
    "package.json",
    "tsconfig.json",
    "next-env.d.ts",
    "next.config.ts",
  ])
    if (fs.existsSync(path.join(root, "apps", name, item)))
      fs.cpSync(path.join(root, "apps", name, item), path.join(target, item), {
        recursive: true,
        filter: (f) => !path.basename(f).startsWith(".env"),
      });
  fs.symlinkSync(
    path.join(root, "apps", name, "node_modules"),
    path.join(target, "node_modules"),
    "junction",
  );
  if (name === "driver") {
    // Existing Driver page imports this public launcher icon; no native configuration is copied.
    const icon = "android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png";
    fs.mkdirSync(path.dirname(path.join(target, icon)), { recursive: true });
    fs.copyFileSync(path.join(root, "apps/driver", icon), path.join(target, icon));
  }
  const config = JSON.parse(fs.readFileSync(path.join(target, "tsconfig.json"), "utf8"));
  config.extends = path.join(root, "tsconfig.base.json");
  fs.writeFileSync(path.join(target, "tsconfig.json"), JSON.stringify(config));
  fs.writeFileSync(
    path.join(target, "eslint.config.mjs"),
    `import base from ${JSON.stringify(pathToFileURL(path.join(root, "eslint.config.mjs")).href)};
import nextPlugin from '@next/eslint-plugin-next';
export default [...base,{files:['src/**/*.{ts,tsx}'],plugins:{'@next/next':nextPlugin},rules:{...nextPlugin.configs.recommended.rules,...nextPlugin.configs['core-web-vitals'].rules}}];\n`,
  );
  return target;
}
const next = require.resolve("next/dist/bin/next");
const env = (host) => ({
  ...baseEnv,
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_SUPABASE_URL: `https://${host}.invalid`,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "TEST-PUBLIC-KEY",
  NEXT_PUBLIC_STUDENT_ENROLLMENT_ENABLED: "true",
  NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN: "pk.TEST",
});
function build(cwd, variables) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [next, "build"], {
      cwd,
      env: variables,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    for (const stream of [child.stdout, child.stderr])
      stream.on("data", (v) => {
        output = (output + v).slice(-8000);
      });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(Error(`Snapshot build failed: ${output}`)),
    );
  });
}
async function start(cwd, variables, port) {
  await new Promise((resolve, reject) => {
    const probe = net.connect({ host: "127.0.0.1", port });
    probe.once("connect", () => {
      probe.destroy();
      reject(Error(`Test port ${port} is occupied; stopped without using another server.`));
    });
    probe.once("error", (error) => (error.code === "ECONNREFUSED" ? resolve() : reject(error)));
  });
  const server = spawn(
    process.execPath,
    [next, "start", "--hostname", "127.0.0.1", "--port", String(port)],
    { cwd, env: variables, windowsHide: true, stdio: "ignore" },
  );
  servers.push(server);
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw Error("Snapshot server exited.");
    try {
      if ((await fetch(`http://127.0.0.1:${port}`)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw Error("Snapshot server not ready.");
}
async function main() {
  let browser;
  try {
    const studentApp = snapshot("student-transportation"),
      driverApp = snapshot("driver");
    await build(studentApp, env("school-assignment-test"));
    console.log("PASS: env-free Student production build.");
    await build(driverApp, env("driver-preview"));
    console.log("PASS: env-free Driver production build.");
    await start(studentApp, env("school-assignment-test"), 3027);
    await start(driverApp, env("driver-preview"), 3028);
    browser = await chromium.launch();
    const context = await browser.newContext({
      viewport: { width: 414, height: 896 },
      serviceWorkers: "block",
    });
    await context.route("**/*", (r) => {
      const host = new URL(r.request().url()).hostname;
      return host === "127.0.0.1" ? r.continue() : r.abort();
    });
    await context.addInitScript(() =>
      localStorage.setItem(
        "esh-student-transportation-auth",
        JSON.stringify({
          access_token: "TEST",
          refresh_token: "TEST",
          token_type: "bearer",
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { id: "test-staff", email: "staff@example.invalid", aud: "authenticated" },
        }),
      ),
    );
    let routes = [],
      willing = true,
      fail = true,
      savedKeys = [],
      calls = [],
      allowed = true;
    let searchFailed = false,
      slowStarted = false;
    let mapRequests = 0,
      releaseMap;
    await context.route("https://api.mapbox.com/**", (r) =>
      r.fulfill({ json: { version: 8, sources: {}, layers: [] } }),
    );
    await context.route("https://events.mapbox.com/**", (r) => r.fulfill({ json: {} }));
    await context.route("http://127.0.0.1:3027/api/school-routes/suggest", async (r) => {
      const source = routes[0];
      assert.equal(r.request().postDataJSON().revision, source.revision);
      const order = [
        ...source.details.stops.filter((s) => s.kind === "pickup").reverse(),
        ...source.details.stops.filter((s) => s.kind === "dropoff"),
      ];
      const preview = (sequence, seconds) => ({
        stops: sequence.map((s, i) => ({
          address: `TEST STOP ${i}`,
          latitude: 40 + i / 1000,
          longitude: -75 - i / 1000,
        })),
        route: {
          geometry: {
            type: "LineString",
            coordinates: [
              [-75, 40],
              [-75.1, 40.1],
            ],
          },
          distanceMeters: 1000,
          durationSeconds: seconds,
          roadPointOffsets: [{ stopIndex: 2, distanceMeters: 167 }],
        },
      });
      await r.fulfill({
        json: {
          revision: source.revision,
          improved: true,
          order,
          current: preview(source.details.stops, 600),
          suggested: preview(order, 500),
        },
      });
    });
    await context.route("http://127.0.0.1:3027/api/school-routes/preview", async (r) => {
      const attempt = ++mapRequests;
      const body = r.request().postDataJSON();
      assert.equal(body.routeId, routes[0].route_id);
      if (attempt === 1) {
        await new Promise((resolve) => {
          releaseMap = resolve;
        });
        return r.fulfill({
          status: 503,
          json: { message: "Address lookup unavailable for stop 2. Try again." },
        });
      }
      if (attempt === 2) return r.fulfill({ json: { stops: [] } });
      const stops = routes[0].details.stops.map((stop, i) => {
        const student = routes[0].details.students.find((s) => s.id === stop.studentId);
        return {
          address: stop.kind === "pickup" ? student.home : student.school,
          accuracy: i === 1 ? "interpolated" : "rooftop",
          latitude: 40 + i / 1000,
          longitude: -75 - i / 1000,
        };
      });
      return r.fulfill({
        json: {
          stops,
          route: {
            geometry: {
              type: "LineString",
              coordinates: stops.map((s) => [s.longitude, s.latitude]),
            },
            distanceMeters: 1000,
            durationSeconds: 100,
            roadPointOffsets: [{ stopIndex: 2, distanceMeters: 167 }],
          },
        },
      });
    });
    await context.route("http://127.0.0.1:3027/api/geography", async (r) => {
      const body = r.request().postDataJSON();
      assert.equal(body.action, "route-search");
      assert.equal(body.tenantId, tenant);
      if (body.query === "TEST SEARCH FAILURE" && !searchFailed) {
        searchFailed = true;
        return r.fulfill({ status: 503, json: { message: "Mapping unavailable" } });
      }
      if (body.query === "TEST SLOW LOOKUP") {
        slowStarted = true;
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      const address =
        body.query === "TEST SCHOOL LOOKUP"
          ? "8500 Essington Avenue, Philadelphia, PA 19153"
          : "6434 Buist Avenue, Philadelphia, PA 19142";
      return r
        .fulfill({
          json: {
            suggestions: [{ address, latitude: 39.92, longitude: -75.22, loadingInstructions: "" }],
          },
        })
        .catch(() => {});
    });
    await context.route("https://school-assignment-test.invalid/**", (r) => {
      const name = new URL(r.request().url()).pathname.split("/").pop();
      if (name === "my_student_enrollment_context")
        return r.fulfill({
          json: {
            personId: "test-staff",
            programs: [
              {
                tenantId: tenant,
                name: "TEST COMPANY",
                canEnroll: false,
                canReview: true,
                canConfigure: false,
                enrollmentEnabled: true,
              },
            ],
          },
        });
      if (name === "school_route_workspace")
        return allowed
          ? r.fulfill({
              json: {
                routes,
                drivers: [{ id: driverId, name: "TEST DRIVER", willing }],
                vehicles: [{ id: vehicleId, name: "TEST VAN" }],
              },
            })
          : r.fulfill({ status: 403, json: { message: "denied" } });
      if (name === "save_school_route") {
        const args = r.request().postDataJSON();
        savedKeys.push(args.request_value);
        calls.push(args);
        if (fail) {
          fail = false;
          return r.abort();
        }
        const found = routes.find((route) => route.route_id === args.r),
          revision = (found?.revision ?? 0) + 1;
        const value = {
          route_id: args.r,
          tenant_id: tenant,
          revision,
          state: args.state_value,
          driver_profile_id: args.driver_value,
          vehicle_id: args.vehicle_value,
          vehicle_label: "TEST VAN",
          details: args.data_value,
        };
        routes = [...routes.filter((route) => route.route_id !== args.r), value];
        return r.fulfill({ json: revision });
      }
      return r.fulfill({ json: [] });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:3027/admin?section=routes");
    await page.getByRole("button", { name: "New school route", exact: true }).click();
    await page.getByLabel("Route name", { exact: true }).fill("TEST FLEXIBLE ROUTE");
    await page.getByLabel("First service date").fill("2026-12-01");
    await page.getByLabel("Last service date").fill("2027-06-01");
    for (let i = 0; i < 4; i++) {
      await page.getByRole("button", { name: "Add student", exact: true }).click();
      await page.getByLabel("Student name", { exact: true }).nth(i).fill(`TEST CHILD ${i}`);
      await page
        .getByLabel("Home pickup address", { exact: true })
        .nth(i)
        .fill(`${i + 10} TEST HOME ROAD`);
      await page
        .getByLabel("School address", { exact: true })
        .nth(i)
        .fill(`${i + 20} TEST SCHOOL ROAD`);
    }
    const home = page.getByLabel("Home pickup address", { exact: true }).first();
    const school = page.getByLabel("School address", { exact: true }).first();
    const homePicker = page.locator(".student-address-picker").nth(0);
    const schoolPicker = page.locator(".student-address-picker").nth(1);
    await home.fill("TEST HOME LOOKUP");
    await homePicker.getByRole("option").waitFor();
    await home.press("ArrowDown");
    await home.press("Enter");
    await expect(home).toHaveValue("6434 Buist Avenue, Philadelphia, PA 19142");
    await school.fill("TEST SCHOOL LOOKUP");
    await schoolPicker.getByRole("option").click();
    await expect(school).toHaveValue("8500 Essington Avenue, Philadelphia, PA 19153");
    await expect(page.getByLabel("Home pickup address", { exact: true }).nth(1)).toHaveValue(
      "11 TEST HOME ROAD",
    );
    await home.fill("TEST SLOW LOOKUP");
    await expect.poll(() => slowStarted).toBe(true);
    await home.fill("TEST SEARCH FAILURE");
    await homePicker.getByRole("button", { name: "Retry address search" }).click();
    await homePicker.getByRole("option").click();
    await expect(home).toHaveValue("6434 Buist Avenue, Philadelphia, PA 19142");
    await expect(homePicker.getByRole("option")).toHaveCount(0);
    await page.getByLabel("Assignment status").selectOption("assigned");
    await expect(page.getByLabel("Assignment status")).toHaveValue("assigned");
    await expect(page.getByLabel("Driver", { exact: true })).toHaveValue("");
    await expect(page.getByLabel("Vehicle", { exact: true })).toHaveValue("");
    await page.getByLabel("Driver", { exact: true }).selectOption(driverId);
    await page.getByLabel("Vehicle", { exact: true }).selectOption(vehicleId);
    await page.getByRole("button", { name: "Save route", exact: true }).click();
    await page.getByText("Route could not be saved.", { exact: false }).waitFor();
    await expect(page.getByLabel("Route name", { exact: true })).toHaveValue("TEST FLEXIBLE ROUTE");
    await page.getByRole("button", { name: "Save route", exact: true }).click();
    await page.getByText("Route saved.", { exact: false }).waitFor();
    assert.equal(savedKeys[0], savedKeys[1]);
    assert.equal(calls[1].data_value.students.length, 4);
    assert.equal(calls[1].data_value.stops.length, 8);
    assert.equal(calls[1].data_value.students[0].home, "6434 Buist Avenue, Philadelphia, PA 19142");
    assert.equal(
      calls[1].data_value.students[0].school,
      "8500 Essington Avenue, Philadelphia, PA 19153",
    );
    assert.equal(routes.length, 1);
    await page.getByRole("button", { name: "Close editor", exact: true }).click();
    await page.reload();
    await page.getByText("TEST FLEXIBLE ROUTE", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Edit route", exact: true }).click();
    await expect(page.getByLabel("Route name", { exact: true })).toBeFocused();
    await expect(page.getByLabel("Home pickup address", { exact: true }).first()).toHaveValue(
      "6434 Buist Avenue, Philadelphia, PA 19142",
    );
    const savedCard = page
      .locator("article")
      .filter({ has: page.getByRole("heading", { name: "TEST FLEXIBLE ROUTE", exact: true }) });
    const beforeAssignmentNavigation = JSON.stringify(routes);
    for (const width of [320, 414, 1024]) {
      await page.setViewportSize({ width, height: 896 });
      await savedCard
        .getByRole("button", { name: "Assign Driver and vehicle", exact: true })
        .click();
      const assignment = page.getByRole("combobox", { name: "Assignment status", exact: true });
      await expect(assignment).toBeFocused();
      await expect(assignment).toHaveValue("assigned");
      const bounds = await assignment.boundingBox();
      assert.ok(
        bounds && bounds.y >= 0 && bounds.y + bounds.height < 700,
        `Assignment outside visible action area at ${width}px`,
      );
      await expect(page.getByLabel("Driver", { exact: true })).toHaveValue(driverId);
      await expect(page.getByLabel("Vehicle", { exact: true })).toHaveValue(vehicleId);
      await expect(page.getByLabel("Student name", { exact: true })).toHaveCount(4);
      assert.equal(JSON.stringify(routes), beforeAssignmentNavigation);
      assert.equal(calls.length, 2, "Opening assignment must not save or reassign");
      await savedCard.getByRole("button", { name: "Edit route", exact: true }).click();
      await expect(page.getByLabel("Route name", { exact: true })).toBeFocused();
      const nameBounds = await page.getByLabel("Route name", { exact: true }).boundingBox();
      assert.ok(nameBounds && nameBounds.y >= 0 && nameBounds.y + nameBounds.height < 700);
    }
    await page.setViewportSize({ width: 414, height: 896 });
    await page.getByRole("button", { name: "Suggest stop order", exact: true }).click();
    const comparison = page.getByLabel("Stop-order comparison", { exact: true });
    await expect(comparison).toBeVisible();
    await expect(
      comparison.getByText("Approximate road access. Your saved addresses have not changed."),
    ).toHaveCount(2);
    await expect(comparison.getByText(/Stop 3: the driving route is 167 metres/)).toHaveCount(2);
    await expect(comparison.getByText("Estimated saving:", { exact: false })).toBeVisible();
    await comparison.getByRole("button", { name: "Use suggested order", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Suggest stop order", exact: true }),
    ).toBeDisabled();
    assert.equal(calls.length, 2, "Accepting a suggestion must not save");
    assert.equal(
      JSON.stringify(routes),
      beforeAssignmentNavigation,
      "Saved assignment must remain unchanged",
    );
    await expect(page.getByLabel("Driver", { exact: true })).toHaveValue(driverId);
    await expect(page.getByLabel("Vehicle", { exact: true })).toHaveValue(vehicleId);
    await savedCard.getByRole("button", { name: "Edit route", exact: true }).click();
    await savedCard.getByRole("button", { name: "Assign Driver and vehicle", exact: true }).click();
    const assignmentEvidence = path.join(root, "tmp/school-assignment-evidence");
    fs.mkdirSync(assignmentEvidence, { recursive: true });
    await page.screenshot({ path: path.join(assignmentEvidence, "assignment-navigation-414.png") });
    await savedCard.getByRole("button", { name: "Show route map", exact: true }).click();
    const mapPanel = savedCard.getByRole("region", {
      name: "TEST FLEXIBLE ROUTE map preview",
      exact: true,
    });
    await expect(mapPanel.getByRole("status")).toHaveText("Loading route map…");
    await expect.poll(() => typeof releaseMap).toBe("function");
    releaseMap();
    await expect(mapPanel.getByRole("alert")).toContainText(
      "Address lookup unavailable for stop 2. Try again.",
    );
    await expect(mapPanel.getByRole("alert")).toBeVisible();
    assert.equal(routes.length, 1);
    await savedCard.getByRole("button", { name: "Retry route map", exact: true }).click();
    await expect(mapPanel.getByRole("alert")).toContainText(
      "Map preview unavailable. Please retry.",
    );
    await savedCard.getByRole("button", { name: "Retry route map", exact: true }).click();
    await expect(mapPanel.locator(".student-route-preview")).toBeVisible();
    await expect(mapPanel.getByText(/Stop 3: the driving route is 167 metres/)).toBeVisible();
    await expect(mapPanel).toContainText("Proposed road route:");
    await expect(mapPanel).toContainText("Estimated street positions at stops: 2.");
    assert.equal(mapRequests, 3);
    const mapEvidence = path.join(root, "tmp/school-assignment-evidence");
    fs.mkdirSync(mapEvidence, { recursive: true });
    await savedCard.screenshot({ path: path.join(mapEvidence, "inline-route-map-414.png") });
    await page
      .getByLabel("Home pickup address", { exact: true })
      .first()
      .fill("TEST UNSAVED DIFFERENT ADDRESS");
    await page.getByRole("button", { name: "Edit route", exact: true }).click();
    await expect(page.getByLabel("Home pickup address", { exact: true }).first()).toHaveValue(
      "6434 Buist Avenue, Philadelphia, PA 19142",
    );
    await page.getByRole("button", { name: "Close editor", exact: true }).click();
    await page.getByRole("button", { name: "Copy for return journey", exact: true }).click();
    await expect(page.getByLabel("Journey", { exact: true })).toHaveValue("return");
    await expect(page.getByLabel("Assignment status")).toHaveValue("draft");
    await expect(page.getByLabel("Student name", { exact: true })).toHaveCount(4);
    for (const width of [320, 414, 1024]) {
      await page.setViewportSize({ width, height: 896 });
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `Staff overflow at ${width}`,
      );
    }
    const evidence = path.join(root, "tmp/school-assignment-evidence");
    fs.mkdirSync(evidence, { recursive: true });
    await page.setViewportSize({ width: 414, height: 896 });
    await page.screenshot({ path: path.join(evidence, "staff-414.png"), fullPage: true });
    await page.getByRole("button", { name: "Close editor", exact: true }).click();
    allowed = false;
    await page.getByRole("button", { name: "Refresh routes", exact: true }).click();
    await expect(page.getByText("TEST FLEXIBLE ROUTE", { exact: true })).toHaveCount(0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: saved-card Assignment and Edit focus/viewport at320/414/1024 without writes; inline map loading/error/retry, malformed-map rejection, saved-card placement; address typeahead, isolation, save retry, return copy and responsive staff layouts.",
    );
    const driverContext = await browser.newContext({
      viewport: { width: 414, height: 896 },
      serviceWorkers: "block",
    });
    const driverPage = await driverContext.newPage();
    const { setupDriverPreview } = require("../../tests/fixtures/driver-preview.cjs");
    await setupDriverPreview(driverPage);
    let driverMapRequests = 0;
    await driverPage.route("**/api/school-routes/preview", async (r) => {
      const route = routes.find((route) => route.state === "assigned");
      assert.equal(r.request().postDataJSON().routeId, route.route_id);
      assert.equal(r.request().postDataJSON().revision, route.revision);
      if (++driverMapRequests === 1)
        return r.fulfill({
          status: 503,
          json: { message: "Road routing unavailable. Please retry." },
        });
      return r.fulfill({
        json: {
          stops: route.details.stops.map((s, i) => ({
            address: `TEST STOP ${i}`,
            latitude: 40 + i / 1000,
            longitude: -75 - i / 1000,
          })),
          route: {
            geometry: {
              type: "LineString",
              coordinates: [
                [-75, 40],
                [-75.1, 40.1],
              ],
            },
            durationSeconds: 300,
            distanceMeters: 1000,
            roadPointOffsets: [{ stopIndex: 2, distanceMeters: 167 }],
          },
        },
      });
    });
    await driverPage.route("https://api.mapbox.com/**", (r) =>
      r.fulfill({ json: { version: 8, sources: {}, layers: [] } }),
    );
    await driverPage.route("https://tiles.openfreemap.org/**", (r) => r.abort());
    await driverPage.route("**/rest/v1/rpc/my_driver_school_routes", (r) =>
      r.fulfill({
        json: { willing, routes: routes.filter((route) => route.state === "assigned") },
      }),
    );
    await driverPage.route("**/rest/v1/rpc/set_my_school_route_willingness", (r) => {
      willing = r.request().postDataJSON().enabled_value;
      return r.fulfill({ json: willing });
    });
    await driverPage.goto("http://127.0.0.1:3028/");
    await driverPage.getByRole("button", { name: "Open driver menu", exact: true }).click();
    await driverPage.getByRole("button", { name: "School Routes", exact: true }).click();
    await driverPage.getByText("TEST FLEXIBLE ROUTE", { exact: true }).waitFor();
    await driverPage.getByRole("switch", { name: "Accept new school route assignments" }).click();
    await driverPage.getByText("Preference saved.", { exact: false }).waitFor();
    await expect(
      driverPage.getByRole("switch", { name: "Accept new school route assignments" }),
    ).not.toBeChecked();
    await expect(driverPage.getByText("TEST FLEXIBLE ROUTE", { exact: true })).toBeVisible();
    await driverPage.getByText("Students and stops", { exact: true }).click();
    await expect(driverPage.getByText("Pick up TEST CHILD 3", { exact: true })).toBeVisible();
    await driverPage.getByRole("button", { name: "Show route map", exact: true }).click();
    await expect(
      driverPage
        .getByRole("region", { name: "TEST FLEXIBLE ROUTE route map", exact: true })
        .getByRole("alert"),
    ).toContainText("Road routing unavailable");
    await driverPage.getByRole("button", { name: "Retry route map", exact: true }).click();
    const driverMap = driverPage.getByRole("region", {
      name: "TEST FLEXIBLE ROUTE route map",
      exact: true,
    });
    await expect(driverMap.locator(".student-route-preview")).toBeVisible();
    await expect(driverMap.getByText(/Stop 3: the driving route is 167 metres/)).toBeVisible();
    assert.equal(calls.length, 2, "Driver map must not save or change assignment");
    for (const width of [320, 414, 1024]) {
      await driverPage.setViewportSize({ width, height: 896 });
      assert.ok(
        await driverPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        `Driver overflow at ${width}`,
      );
    }
    await driverPage.setViewportSize({ width: 414, height: 896 });
    await driverPage.screenshot({ path: path.join(evidence, "driver-414.png"), fullPage: true });
    console.log(
      "PASS: existing Driver app School Routes entry, assigned multi-school stops, willingness persistence without unassignment, and responsive layouts.",
    );
  } finally {
    if (browser) await browser.close();
    for (const child of servers) {
      child.kill();
    }
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
