import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveStudentStop, studentRoadRoute, type StudentStop } from "./student-geography";
const hint = { latitude: 40, longitude: -75 };
const signal = new AbortController().signal;
const feature = (accuracy = "rooftop", confidence = "exact") => ({
  geometry: { coordinates: [-75, 40] },
  properties: {
    feature_type: "address",
    full_address: "TEST 123 Street, City, PA",
    match_code: { confidence },
    coordinates: {
      accuracy,
      routable_points: [{ name: "default", latitude: 40.0001, longitude: -75 }],
    },
  },
});
afterEach(() => vi.unstubAllGlobals());
describe("Student precision and proposed road routes", () => {
  it("persists permanent address and separate routable point, never approves safety", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({ features: [feature()] }));
    vi.stubGlobal("fetch", fetcher);
    const stop = await resolveStudentStop("TEST ADDRESS", hint, "North gate", "test", signal);
    expect(stop).toMatchObject({
      latitude: 40.0001,
      addressLatitude: 40,
      pointSource: "routable",
      loadingInstructions: "North gate",
      safetyStatus: "unreviewed",
    });
    expect(new URL(fetcher.mock.calls[0]![0] as URL).searchParams.get("permanent")).toBe("true");
  });
  it.each([
    ["interpolated", "exact"],
    ["approximate", "exact"],
    ["rooftop", "medium"],
  ])("rejects uncertain %s/%s results", async (accuracy, confidence) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ features: [feature(accuracy, confidence)] })),
    );
    await expect(resolveStudentStop("TEST", hint, "", "test", signal)).rejects.toThrow("precise");
  });
  it("does not silently resolve a different neighborhood", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ features: [feature()] })));
    await expect(
      resolveStudentStop("TEST", { latitude: 41, longitude: -75 }, "", "test", signal),
    ).rejects.toThrow();
  });
  it("allows the observed medium/interpolated street match for company previews only", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementation(() =>
          Promise.resolve(Response.json({ features: [feature("interpolated", "medium")] })),
        ),
    );
    await expect(resolveStudentStop("TEST", hint, "", "test", signal)).rejects.toThrow("precise");
    const result = await resolveStudentStop(
      "TEST",
      hint,
      "",
      "test",
      signal,
      undefined,
      "booking_preview",
    );
    expect(result.accuracy).toBe("interpolated");
    expect(result.safetyStatus).toBe("unreviewed");
    expect(result.addressLatitude).toBe(40);
  });
  it.each([
    ["approximate", "medium"],
    ["interpolated", "low"],
  ])("keeps broad/low-confidence %s/%s matches out of previews", async (accuracy, confidence) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ features: [feature(accuracy, confidence)] })),
    );
    await expect(
      resolveStudentStop("TEST", hint, "", "test", signal, undefined, "booking_preview"),
    ).rejects.toThrow("precise");
  });
  it("requests actual ordered multi-stop curbside geometry with the driving profile", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        waypoints: [{ distance: 0 }, { distance: 10 }, { distance: 5 }, { distance: 0 }],
        routes: [
          {
            distance: 1000,
            duration: 200,
            geometry: {
              type: "LineString",
              coordinates: [
                [-75, 40],
                [-75.01, 40.01],
              ],
            },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    const stops = Array.from(
      { length: 4 },
      (_, i) => ({ ...hint, longitude: -75 + i / 100 }) as StudentStop,
    );
    const result = await studentRoadRoute(stops, "test", signal);
    expect(result.distanceMeters).toBe(1000);
    const url = new URL(fetcher.mock.calls[0]![0] as URL);
    expect(url.pathname).toContain("/mapbox/driving/");
    expect(url.searchParams.get("approaches")).toBe("curb;curb;curb;curb");
  });
  it("rejects road snapping far away from the selected loading point", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          waypoints: [{ distance: 500 }, { distance: 0 }],
          routes: [
            {
              distance: 100,
              duration: 20,
              geometry: {
                type: "LineString",
                coordinates: [
                  [-75, 40],
                  [-75, 41],
                ],
              },
            },
          ],
        }),
      ),
    );
    await expect(studentRoadRoute([hint, hint] as StudentStop[], "test", signal)).rejects.toThrow(
      "sufficiently close",
    );
  });
  it("discloses large offsets in planning previews while keeping reviewed routing strict", async () => {
    const fetcher = vi.fn().mockImplementation(() =>
      Promise.resolve(
        Response.json({
          waypoints: [{ distance: 166.485 }, { distance: 0 }],
          routes: [
            {
              distance: 1000,
              duration: 200,
              geometry: {
                type: "LineString",
                coordinates: [
                  [-75, 40],
                  [-75.1, 40.1],
                ],
              },
            },
          ],
        }),
      ),
    );
    vi.stubGlobal("fetch", fetcher);
    const stops = [{ ...hint }, { ...hint }] as StudentStop[];
    const before = JSON.stringify(stops);
    await expect(studentRoadRoute(stops, "test", signal)).rejects.toThrow("sufficiently close");
    const preview = await studentRoadRoute(stops, "test", signal, undefined, "planning_preview");
    expect(preview.roadPointOffsets).toEqual([{ stopIndex: 0, distanceMeters: 167 }]);
    expect(preview.durationSeconds).toBe(200);
    expect(JSON.stringify(stops)).toBe(before);
  });
  it.each([NaN, -1])(
    "still rejects invalid waypoint offsets in planning previews: %s",
    async (distance) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          Response.json({
            waypoints: [{ distance }, { distance: 0 }],
            routes: [
              {
                distance: 1000,
                duration: 200,
                geometry: {
                  type: "LineString",
                  coordinates: [
                    [-75, 40],
                    [-75.1, 40.1],
                  ],
                },
              },
            ],
          }),
        ),
      );
      await expect(
        studentRoadRoute(
          [hint, hint] as StudentStop[],
          "test",
          signal,
          undefined,
          "planning_preview",
        ),
      ).rejects.toThrow();
    },
  );
});
