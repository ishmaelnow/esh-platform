import { describe, it, expect } from "vitest";
import { readSchoolRoutePreview, schoolRouteMapError } from "./route-map";
describe("school map response boundary", () => {
  it("shows only fixed safe diagnostics", () => {
    expect(schoolRouteMapError({ message: "PRIVATE PROVIDER TOKEN" })).toBe(
      "Map preview unavailable. Please retry.",
    );
    expect(
      schoolRouteMapError({
        message:
          "No precise street address was found for stop 2. Edit that address and select a suggestion.",
      }),
    ).toContain("stop 2");
    expect(schoolRouteMapError({ message: "Road routing unavailable. Please retry." })).toBe(
      "Road routing unavailable. Please retry.",
    );
  });
  it("rejects empty or malformed successful responses rather than mounting a blank map", () => {
    expect(() => readSchoolRoutePreview(null)).toThrow();
    expect(() => readSchoolRoutePreview({ stops: [], route: {} })).toThrow();
    const value = {
      stops: [
        { address: "TEST A", latitude: 40, longitude: -75 },
        { address: "TEST B", latitude: 40.1, longitude: -75.1 },
      ],
      route: {
        geometry: {
          type: "LineString",
          coordinates: [
            [-75, 40],
            [-75.1, 40.1],
          ],
        },
        distanceMeters: 1000,
        durationSeconds: 100,
      },
    };
    expect(readSchoolRoutePreview(value).stops).toHaveLength(2);
    expect(
      readSchoolRoutePreview({
        ...value,
        route: { ...value.route, roadPointOffsets: [{ stopIndex: 1, distanceMeters: 167 }] },
      }).route.roadPointOffsets,
    ).toHaveLength(1);
    for (const offset of [
      { stopIndex: 2, distanceMeters: 167 },
      { stopIndex: 0, distanceMeters: NaN },
      { stopIndex: -1, distanceMeters: 167 },
    ]) {
      expect(() =>
        readSchoolRoutePreview({ ...value, route: { ...value.route, roadPointOffsets: [offset] } }),
      ).toThrow();
    }
    value.route.geometry.coordinates[0] = [NaN, 40];
    expect(() => readSchoolRoutePreview(value)).toThrow();
  });
});
