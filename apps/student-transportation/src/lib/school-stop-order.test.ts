import { describe, expect, it } from "vitest";
import { suggestWindowOrder } from "./school-stop-order";
import type { SchoolRouteStop } from "@esh-platform/supabase";
const stops: SchoolRouteStop[] = [
  { studentId: "a", kind: "pickup" },
  { studentId: "b", kind: "pickup" },
  { studentId: "a", kind: "dropoff" },
  { studentId: "b", kind: "dropoff" },
];
describe("optional directed stop ordering", () => {
  it("finds a faster valid sequence without changing its input", () => {
    const matrix = Array.from({ length: 4 }, () => [100, 100, 100, 100]);
    matrix[1]![0] = 1;
    matrix[0]![3] = 1;
    matrix[3]![2] = 1;
    expect(suggestWindowOrder(stops, matrix)).toEqual([1, 0, 3, 2]);
    expect(stops[0]).toEqual({ studentId: "a", kind: "pickup" });
  });
  it("keeps the existing sequence on equal estimates", () => {
    expect(
      suggestWindowOrder(
        stops,
        Array.from({ length: 4 }, () => [1, 1, 1, 1]),
      ),
    ).toEqual([0, 1, 2, 3]);
  });
  it("never drops a student before their pickup even when that is cheaper", () => {
    const matrix = Array.from({ length: 4 }, () => [9, 9, 9, 9]);
    matrix[2]![3] = 0;
    matrix[3]![0] = 0;
    matrix[0]![1] = 0;
    const result = suggestWindowOrder(stops, matrix);
    expect(result.indexOf(0)).toBeLessThan(result.indexOf(2));
    expect(result.indexOf(1)).toBeLessThan(result.indexOf(3));
  });
  it("rejects unavailable or malformed road matrices", () => {
    expect(() =>
      suggestWindowOrder(
        stops,
        Array.from({ length: 4 }, () => [null, null, null, null]),
      ),
    ).toThrow("No reachable");
    expect(() => suggestWindowOrder(stops, [[1]])).toThrow();
    expect(() =>
      suggestWindowOrder(
        stops,
        Array.from({ length: 4 }, () => [NaN, 1, 1, 1]),
      ),
    ).toThrow();
  });
  it("supports a single student and windows whose pickup was earlier", () => {
    expect(
      suggestWindowOrder(
        [stops[0]!, stops[2]!],
        [
          [0, 2],
          [1, 0],
        ],
      ),
    ).toEqual([0, 1]);
    expect(
      suggestWindowOrder(
        [stops[2]!, stops[3]!],
        [
          [0, 2],
          [1, 0],
        ],
      ),
    ).toEqual([1, 0]);
  });
});
