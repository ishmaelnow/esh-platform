import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type * as MapsModule from "@esh-platform/maps";
import type { StudentStop } from "@esh-platform/maps";
import { schoolRouteIssue, type SchoolRouteDetails } from "@esh-platform/supabase";
const mocks = vi.hoisted(() => ({ road: vi.fn(), fetch: vi.fn() }));
vi.mock("@esh-platform/maps", async (original) => ({
  ...(await original<typeof MapsModule>()),
  studentRoadRoute: mocks.road,
}));
import { schoolOrderPreview } from "./school-order-preview";
function fixture(count = 2) {
  const students = Array.from({ length: count }, (_, i) => ({
    id: String(i),
    name: `TEST ${i}`,
    home: `TEST HOME ${i}`,
    school: `TEST SCHOOL ${i}`,
    requirements: "",
  }));
  const details: SchoolRouteDetails = {
    name: "TEST",
    notes: "",
    direction: "morning",
    timeZone: "America/New_York",
    startDate: "2026-12-01",
    endDate: "2026-12-30",
    startTime: "07:00",
    endTime: "09:00",
    weekdays: [1],
    students,
    stops: (["pickup", "dropoff"] as const).flatMap((kind) =>
      students.map((s) => ({ studentId: s.id, kind })),
    ),
  };
  const stops = details.stops.map((_, i) => ({
    address: `TEST ${i}`,
    latitude: 40 + i / 1000,
    longitude: -75 - i / 1000,
  })) as StudentStop[];
  return { details, stops };
}
const road = (seconds: number) => ({
  geometry: {
    type: "LineString",
    coordinates: [
      [-75, 40],
      [-75.1, 40.1],
    ],
  },
  durationSeconds: seconds,
  distanceMeters: 1000,
});
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mocks.fetch);
  mocks.road.mockResolvedValue(road(600));
  mocks.fetch.mockImplementation((url: URL) => {
    const n = url.pathname.split("/").at(-1)!.split(";").length;
    return Promise.resolve(
      Response.json({
        code: "Ok",
        durations: Array.from({ length: n }, () => Array.from({ length: n }, () => 10)),
      }),
    );
  });
});
afterEach(() => vi.unstubAllGlobals());
it("rejects unusable provider geometry before matrix requests", async () => {
  const f = fixture();
  mocks.road.mockRejectedValue(Error("No road route sufficiently close to the selected stops"));
  await expect(
    schoolOrderPreview(
      f.details,
      f.stops,
      "TEST",
      new AbortController().signal,
      "http://localhost",
    ),
  ).rejects.toThrow("Review their street addresses");
  expect(mocks.fetch).not.toHaveBeenCalled();
});
it("continues comparison with disclosed offsets and opts into preview routing only", async () => {
  const f = fixture();
  mocks.road.mockResolvedValue({
    ...road(600),
    roadPointOffsets: [{ stopIndex: 2, distanceMeters: 167 }],
  });
  const result = await schoolOrderPreview(
    f.details,
    f.stops,
    "TEST",
    new AbortController().signal,
    "http://localhost",
  );
  expect(result.current.route.roadPointOffsets).toEqual([{ stopIndex: 2, distanceMeters: 167 }]);
  expect(mocks.fetch).toHaveBeenCalled();
  expect(mocks.road.mock.calls[0]?.[4]).toBe("planning_preview");
});
it("supports larger groups with bounded windows and existing road chunks", async () => {
  const f = fixture(25);
  const before = JSON.stringify(f.details);
  const result = await schoolOrderPreview(
    f.details,
    f.stops,
    "TEST",
    new AbortController().signal,
    "http://localhost",
  );
  expect(result.improved).toBe(false);
  expect(schoolRouteIssue({ ...f.details, stops: result.order })).toBeNull();
  expect(JSON.stringify(f.details)).toBe(before);
  expect(mocks.road.mock.calls.map((c) => (c[0] as StudentStop[]).length)).toEqual([21, 21, 10]);
  expect(
    mocks.fetch.mock.calls.every(
      (c) => (c[0] as URL).pathname.split("/").at(-1)!.split(";").length <= 12,
    ),
  ).toBe(true);
});
it("checks the complete proposed road route and refuses a slower result", async () => {
  const f = fixture();
  mocks.fetch.mockResolvedValue(
    Response.json({
      code: "Ok",
      durations: [
        [100, 100, 100, 1],
        [1, 100, 100, 100],
        [100, 100, 100, 100],
        [100, 100, 1, 100],
      ],
    }),
  );
  mocks.road.mockResolvedValueOnce(road(600)).mockResolvedValueOnce(road(700));
  const result = await schoolOrderPreview(
    f.details,
    f.stops,
    "TEST",
    new AbortController().signal,
    "http://localhost",
  );
  expect(mocks.road).toHaveBeenCalledTimes(2);
  expect(result.improved).toBe(false);
  expect(result.order).toEqual(f.details.stops);
});
it("returns a faster complete route for explicit staff review", async () => {
  const f = fixture();
  mocks.fetch.mockResolvedValue(
    Response.json({
      code: "Ok",
      durations: [
        [100, 100, 100, 1],
        [1, 100, 100, 100],
        [100, 100, 100, 100],
        [100, 100, 1, 100],
      ],
    }),
  );
  mocks.road.mockResolvedValueOnce(road(600)).mockResolvedValueOnce(road(500));
  const result = await schoolOrderPreview(
    f.details,
    f.stops,
    "TEST",
    new AbortController().signal,
    "http://localhost",
  );
  expect(result.improved).toBe(true);
  expect(result.order).toEqual([
    f.details.stops[1],
    f.details.stops[0],
    f.details.stops[3],
    f.details.stops[2],
  ]);
});
