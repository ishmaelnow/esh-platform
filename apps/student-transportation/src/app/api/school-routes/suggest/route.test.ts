import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type * as SupabaseModule from "@esh-platform/supabase";
import type * as GeographyModule from "../../../../lib/school-route-geography";
const mocks = vi.hoisted(() => ({
  user: vi.fn(),
  rpc: vi.fn(),
  resolve: vi.fn(),
  preview: vi.fn(),
}));
vi.mock("@esh-platform/supabase", async (original) => ({
  ...(await original<typeof SupabaseModule>()),
  createAuthenticatedSupabaseClient: () => ({ auth: { getUser: mocks.user }, rpc: mocks.rpc }),
}));
vi.mock("../../../../lib/school-route-geography", async (original) => ({
  ...(await original<typeof GeographyModule>()),
  resolveSchoolAddresses: mocks.resolve,
}));
vi.mock("../../../../lib/school-order-preview", () => ({ schoolOrderPreview: mocks.preview }));
import { POST } from "./route";
const tenant = "00000000-0000-0000-0000-000000000001",
  id = "00000000-0000-0000-0000-000000000002";
const route = {
  route_id: id,
  tenant_id: tenant,
  revision: 2,
  state: "draft",
  details: {
    name: "TEST",
    notes: "",
    direction: "morning",
    timeZone: "America/New_York",
    startDate: "2026-12-01",
    endDate: "2026-12-30",
    startTime: "07:00",
    endTime: "09:00",
    weekdays: [1],
    students: [
      { id: "a", name: "TEST", home: "TEST HOME", school: "TEST SCHOOL", requirements: "" },
    ],
    stops: [
      { studentId: "a", kind: "pickup" },
      { studentId: "a", kind: "dropoff" },
    ],
  },
};
function request(revision = 2, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/school-routes/suggest", {
    method: "POST",
    headers: { authorization: "Bearer TEST", ...headers },
    body: JSON.stringify({ tenantId: tenant, routeId: id, revision }),
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_STUDENT_ENROLLMENT_ENABLED", "true");
  vi.stubEnv("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN", "pk.TEST");
  mocks.user.mockResolvedValue({ data: { user: { email_confirmed_at: "TEST" } } });
  mocks.rpc.mockResolvedValue({ data: { routes: [route] } });
  mocks.resolve.mockResolvedValue([]);
  mocks.preview.mockResolvedValue({ improved: false });
});
afterEach(() => vi.unstubAllEnvs());
it("rejects missing authentication and foreign origin before mapping", async () => {
  expect((await POST(request(2, { authorization: "" }))).status).toBe(401);
  expect((await POST(request(2, { origin: "https://foreign.test" }))).status).toBe(403);
  expect(mocks.resolve).not.toHaveBeenCalled();
});
it("requires company staff access", async () => {
  mocks.rpc.mockResolvedValue({ error: { message: "denied" } });
  expect((await POST(request())).status).toBe(403);
  expect(mocks.resolve).not.toHaveBeenCalled();
});
it("rejects a route outside the authorized tenant", async () => {
  mocks.rpc.mockResolvedValue({ data: { routes: [{ ...route, tenant_id: id }] } });
  expect((await POST(request())).status).toBe(404);
  expect(mocks.resolve).not.toHaveBeenCalled();
});
it("rejects stale revisions before provider use", async () => {
  expect((await POST(request(1))).status).toBe(409);
  expect(mocks.resolve).not.toHaveBeenCalled();
});
it("reads only the authorized saved route and never invokes a write RPC", async () => {
  const response = await POST(request());
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(mocks.rpc.mock.calls).toEqual([["school_route_workspace", { t: tenant }]]);
  expect(mocks.resolve.mock.calls[0]?.[0]).toEqual(["TEST HOME", "TEST SCHOOL"]);
});
it("does not expose provider errors", async () => {
  mocks.preview.mockRejectedValue(Error("PRIVATE PROVIDER DETAIL"));
  const response = await POST(request());
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("PRIVATE");
});
