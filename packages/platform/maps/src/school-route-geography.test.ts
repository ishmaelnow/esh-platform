import { afterEach, expect, it, vi } from "vitest";
import { schoolRoadPreview } from "./school-route-geography";
afterEach(() => vi.unstubAllGlobals());
it("reuses address resolution, chunks larger assignments and preserves full-route offset indices", async () => {
  let geocodes = 0;
  const chunks: number[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation((input: URL) => {
      const url = new URL(input);
      if (url.pathname.includes("/geocode/")) {
        geocodes++;
        return Promise.resolve(
          Response.json({
            features: [
              {
                geometry: { coordinates: [-75, 40] },
                properties: {
                  feature_type: "address",
                  full_address: "TEST ADDRESS",
                  match_code: { confidence: "exact" },
                  coordinates: {
                    accuracy: "rooftop",
                    routable_points: [{ name: "default", longitude: -75, latitude: 40 }],
                  },
                },
              },
            ],
          }),
        );
      }
      const n = url.pathname.split("/").at(-1)!.split(";").length;
      chunks.push(n);
      return Promise.resolve(
        Response.json({
          waypoints: Array.from({ length: n }, (_, i) => ({
            distance: i === 0 || i === n - 1 ? 166.485 : 0,
          })),
          routes: [
            {
              geometry: {
                type: "LineString",
                coordinates: [
                  [-75, 40],
                  [-75.1, 40.1],
                ],
              },
              duration: 100,
              distance: 1000,
            },
          ],
        }),
      );
    }),
  );
  const addresses = Array.from({ length: 50 }, () => "TEST ADDRESS");
  const before = JSON.stringify(addresses);
  const result = await schoolRoadPreview(
    addresses,
    "TEST",
    new AbortController().signal,
    "http://localhost",
  );
  expect(geocodes).toBe(2);
  expect(chunks).toEqual([21, 21, 10]);
  expect(result.stops).toHaveLength(50);
  expect(result.route.roadPointOffsets).toEqual(
    [0, 20, 40, 49].map((stopIndex) => ({ stopIndex, distanceMeters: 167 })),
  );
  expect(result.route.durationSeconds).toBe(300);
  expect(JSON.stringify(addresses)).toBe(before);
});
it("does not fabricate geometry when the provider returns no route", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ features: [] })));
  await expect(
    schoolRoadPreview(
      ["TEST HOME", "TEST SCHOOL"],
      "TEST",
      new AbortController().signal,
      "http://localhost",
    ),
  ).rejects.toThrow("No precise street address");
});
