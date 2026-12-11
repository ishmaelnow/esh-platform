import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as SupabaseModule from "@esh-platform/supabase";
import type * as MapsModule from "@esh-platform/maps";
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
  resolve: vi.fn(),
  road: vi.fn(),
  fetch: vi.fn(),
}));
vi.mock("@esh-platform/supabase", async (original) => ({
  ...(await original<typeof SupabaseModule>()),
  createAuthenticatedSupabaseClient: () => ({ auth: { getUser: mocks.getUser }, rpc: mocks.rpc }),
}));
vi.mock("@esh-platform/maps", async (original) => ({
  ...(await original<typeof MapsModule>()),
  resolveStudentStop: mocks.resolve,
  studentRoadRoute: mocks.road,
}));
import { POST } from "./route";
const tenant = "00000000-0000-0000-0000-000000000001",
  routeId = "00000000-0000-0000-0000-000000000002";
function source(count = 2) {
  const students = Array.from({ length: count }, (_, i) => ({
    id: String(i),
    name: `TEST ${i}`,
    home: `${i} TEST HOME`,
    school: `${i} TEST SCHOOL`,
    requirements: "",
  }));
  return {
    route_id: routeId,
    tenant_id: tenant,
    revision: 1,
    state: "draft",
    details: {
      name: "TEST",
      notes: "",
      direction: "morning",
      timeZone: "America/New_York",
      startDate: "2026-12-01",
      endDate: "2027-06-01",
      startTime: "07:00",
      endTime: "09:00",
      weekdays: [1],
      students,
      stops: ["pickup", "dropoff"].flatMap((kind) =>
        students.map((s) => ({ studentId: s.id, kind })),
      ),
    },
  };
}
function request(headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/school-routes/preview", {
    method: "POST",
    headers: { authorization: "Bearer TEST", ...headers },
    body: JSON.stringify({ tenantId: tenant, routeId }),
  });
}
describe("company school route map", () => {
  it("returns disclosed planning offsets without changing saved route data", async () => {
    mocks.road.mockResolvedValue({
      geometry: {
        type: "LineString",
        coordinates: [
          [-75, 40],
          [-75.1, 40.1],
        ],
      },
      distanceMeters: 1000,
      durationSeconds: 100,
      roadPointOffsets: [{ stopIndex: 2, distanceMeters: 167 }],
    });
    const response = await POST(request());
    expect(response.status).toBe(200);
    const payload = (await response.json()) as { route: { roadPointOffsets: unknown } };
    expect(payload.route.roadPointOffsets).toEqual([{ stopIndex: 2, distanceMeters: 167 }]);
    expect(mocks.road.mock.calls[0]?.[4]).toBe("planning_preview");
    expect(mocks.rpc.mock.calls).toEqual([["school_route_workspace", { t: tenant }]]);
  });
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NEXT_PUBLIC_STUDENT_ENROLLMENT_ENABLED", "true");
    vi.stubEnv("NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN", "pk.TEST");
    vi.stubGlobal("fetch", mocks.fetch);
    mocks.getUser.mockResolvedValue({ data: { user: { email_confirmed_at: "TEST" } } });
    mocks.rpc.mockResolvedValue({ data: { routes: [source()] } });
    mocks.fetch.mockImplementation(() =>
      Promise.resolve(Response.json({ features: [{ geometry: { coordinates: [-75, 40] } }] })),
    );
    mocks.resolve.mockImplementation((address: string) =>
      Promise.resolve({ address, latitude: 40, longitude: -75 }),
    );
    mocks.road.mockResolvedValue({
      geometry: {
        type: "LineString",
        coordinates: [
          [-75, 40],
          [-75.1, 40.1],
        ],
      },
      distanceMeters: 1000,
      durationSeconds: 100,
    });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("denies unauthenticated and cross-origin calls before provider access", async () => {
    expect((await POST(request({ authorization: "" }))).status).toBe(401);
    expect((await POST(request({ origin: "https://other.invalid" }))).status).toBe(403);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("denies nonstaff before mapping", async () => {
    mocks.rpc.mockResolvedValue({ error: { message: "denied" } });
    expect((await POST(request())).status).toBe(403);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("only maps a route returned by the authorized company projection", async () => {
    mocks.rpc.mockResolvedValue({ data: { routes: [] } });
    expect((await POST(request())).status).toBe(404);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("batches provider waypoints without imposing a student-count limit", async () => {
    mocks.rpc.mockResolvedValue({ data: { routes: [source(25)] } });
    const response = await POST(request());
    expect(response.status).toBe(200);
    const result = (await response.json()) as {
      stops: unknown[];
      route: { distanceMeters: number };
    };
    expect(result.stops).toHaveLength(50);
    expect(mocks.road).toHaveBeenCalledTimes(3);
    expect(mocks.road.mock.calls.map((c) => (c[0] as unknown[]).length)).toEqual([21, 21, 10]);
    expect(result.route.distanceMeters).toBe(3000);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mocks.resolve).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Object),
      "",
      "pk.TEST",
      expect.any(AbortSignal),
      "http://localhost",
      "booking_preview",
    );
  });
  it("reports provider failure without returning private error text", async () => {
    mocks.fetch.mockRejectedValue(Error("PRIVATE KEY OR PROVIDER DETAIL"));
    const result = await POST(request());
    expect(result.status).toBe(503);
    expect(await result.text()).not.toContain("PRIVATE");
  });
  it("identifies the stop with no precise address without exposing student data", async () => {
    mocks.fetch.mockResolvedValueOnce(Response.json({ features: [] }));
    const response = await POST(request());
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      message:
        "No precise street address was found for stop 1. Edit that address and select a suggestion.",
    });
  });
  it("distinguishes a directions outage from an address failure", async () => {
    mocks.road.mockRejectedValue(Error("PRIVATE PROVIDER FAILURE"));
    const response = await POST(request());
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ message: "Road routing unavailable. Please retry." });
  });
});
