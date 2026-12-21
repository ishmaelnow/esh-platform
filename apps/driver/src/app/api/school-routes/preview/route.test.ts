import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type * as SupabaseModule from "@esh-platform/supabase";
import type * as MapsModule from "@esh-platform/maps";
const mocks = vi.hoisted(() => ({ user: vi.fn(), rpc: vi.fn(), preview: vi.fn() }));
vi.mock("@esh-platform/supabase", async (original) => ({
  ...(await original<typeof SupabaseModule>()),
  createAuthenticatedSupabaseClient: () => ({ auth: { getUser: mocks.user }, rpc: mocks.rpc }),
}));
vi.mock("@esh-platform/maps", async (original) => ({
  ...(await original<typeof MapsModule>()),
  schoolRoadPreview: mocks.preview,
}));
import { POST } from "./route";
const id = "00000000-0000-0000-0000-000000000002";
const source = {
  route_id: id,
  tenant_id: "00000000-0000-0000-0000-000000000001",
  revision: 2,
  state: "assigned",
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
const request = (revision = 2, headers: Record<string, string> = {}, extra: object = {}) =>
  new Request("https://driver.test/api/school-routes/preview", {
    method: "POST",
    headers: { authorization: "Bearer TEST", ...headers },
    body: JSON.stringify({ routeId: id, revision, ...extra }),
  });
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN", "pk.TEST");
  mocks.user.mockResolvedValue({ data: { user: { email_confirmed_at: "TEST" } } });
  mocks.rpc.mockResolvedValue({ data: { routes: [source] } });
  mocks.preview.mockResolvedValue({ stops: [], route: {} });
});
afterEach(() => vi.unstubAllEnvs());
it("denies missing sign-in and foreign origin before mapping", async () => {
  expect((await POST(request(2, { authorization: "" }))).status).toBe(401);
  expect((await POST(request(2, { origin: "https://foreign.test" }))).status).toBe(403);
  expect(mocks.preview).not.toHaveBeenCalled();
});
it("requires a confirmed current Driver", async () => {
  mocks.user.mockResolvedValue({ data: { user: {} } });
  expect((await POST(request())).status).toBe(401);
  mocks.user.mockResolvedValue({ data: { user: { email_confirmed_at: "TEST" } } });
  mocks.rpc.mockResolvedValue({ error: { message: "inactive" } });
  expect((await POST(request())).status).toBe(403);
  expect(mocks.preview).not.toHaveBeenCalled();
});
it("rejects another Driver's, removed, draft or archived assignment", async () => {
  for (const routes of [
    [],
    [{ ...source, state: "draft" }],
    [{ ...source, state: "archived" }],
    [{ ...source, route_id: source.tenant_id }],
  ]) {
    mocks.rpc.mockResolvedValue({ data: { routes } });
    expect((await POST(request())).status).toBe(404);
  }
  expect(mocks.preview).not.toHaveBeenCalled();
});
it("rejects stale revision before provider use", async () => {
  expect((await POST(request(1))).status).toBe(409);
  expect(mocks.preview).not.toHaveBeenCalled();
});
it("maps saved addresses only and invokes no write RPC", async () => {
  const response = await POST(request());
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(mocks.rpc.mock.calls).toEqual([["my_driver_school_routes"]]);
  expect(mocks.preview.mock.calls[0]?.[0]).toEqual(["TEST HOME", "TEST SCHOOL"]);
});
it("handles missing configuration and conceals provider internals", async () => {
  vi.stubEnv("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN", "");
  expect((await POST(request())).status).toBe(503);
  vi.stubEnv("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN", "pk.TEST");
  mocks.preview.mockRejectedValue(Error("PRIVATE SECRET"));
  const response = await POST(request());
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("PRIVATE");
});

const journeyId = "00000000-0000-0000-0000-000000000090";
const journey = () => ({
  journey_id: journeyId,
  route_id: id,
  route_revision: 2,
  tenant_id: source.tenant_id,
  driver_profile_id: "TEST DRIVER",
  vehicle_id: "TEST VEHICLE",
  driver_label: "TEST DRIVER",
  vehicle_label: "TEST VAN",
  service_date: "2026-12-14",
  time_zone: source.details.timeZone,
  details: {
    ...source.details,
    students: [{ ...source.details.students[0], home: "FROZEN HOME" }],
  },
  stop_states: ["pending", "pending"],
  state: "in_progress",
  revision: 1,
  started_at: "2026-12-14T12:00:00Z",
  finished_at: null,
});
it("maps the owned frozen journey after a recurring assignment changes, without writes", async () => {
  mocks.rpc.mockResolvedValue({ data: { journeys: [journey()], startable: [] } });
  const response = await POST(request(2, {}, { journeyId, addresses: ["UNTRUSTED HOME"] }));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(mocks.rpc.mock.calls).toEqual([["my_school_journeys"]]);
  expect(mocks.preview.mock.calls[0]?.[0]).toEqual(["FROZEN HOME", "TEST SCHOOL"]);
});
it("rejects foreign, mismatched and unavailable daily journeys before mapping", async () => {
  for (const journeys of [[], [{ ...journey(), route_id: source.tenant_id }]]) {
    mocks.rpc.mockResolvedValue({ data: { journeys, startable: [] } });
    expect((await POST(request(2, {}, { journeyId }))).status).toBe(404);
  }
  mocks.rpc.mockResolvedValue({ error: { message: "PRIVATE ACCESS FAILURE" } });
  expect((await POST(request(2, {}, { journeyId }))).status).toBe(403);
  expect(mocks.preview).not.toHaveBeenCalled();
});
it("validates daily snapshot revision, shape and journey identifier", async () => {
  mocks.rpc.mockResolvedValue({ data: { journeys: [journey()], startable: [] } });
  expect((await POST(request(1, {}, { journeyId }))).status).toBe(409);
  expect((await POST(request(2, {}, { journeyId: "invalid" }))).status).toBe(400);
  mocks.rpc.mockResolvedValue({
    data: { journeys: [{ ...journey(), stop_states: [] }], startable: [] },
  });
  expect((await POST(request(2, {}, { journeyId }))).status).toBe(503);
  expect(mocks.preview).not.toHaveBeenCalled();
});
