import { describe, expect, it } from "vitest";
import {
  readSchoolRoutes,
  schoolRouteIssue,
  schoolRouteStops,
  schoolStopAddress,
  type SchoolRouteDetails,
} from "./school-routes";
function details(count: number): SchoolRouteDetails {
  const students = Array.from({ length: count }, (_, i) => ({
    id: `student-${i}`,
    name: `TEST ${i}`,
    home: `${i} TEST HOME ROAD`,
    school: `${i} TEST SCHOOL ROAD`,
    requirements: "",
  }));
  return {
    name: "TEST ROUTE",
    direction: "morning",
    timeZone: "America/New_York",
    startDate: "2026-12-01",
    endDate: "2027-06-01",
    startTime: "07:00",
    endTime: "09:00",
    weekdays: [1, 2, 3, 4, 5],
    students,
    stops: schoolRouteStops(students),
    notes: "",
  };
}
describe("company school routes", () => {
  it.each([1, 2, 4, 30])("supports %i students without a shared-school requirement", (count) => {
    const d = details(count);
    expect(schoolRouteIssue(d)).toBeNull();
    expect(d.stops).toHaveLength(count * 2);
  });
  it("uses each student's school and swaps the journey for return", () => {
    const d = details(4);
    expect(schoolStopAddress(d, d.stops[4]!).address).toBe(d.students[0]!.school);
    d.direction = "return";
    expect(schoolStopAddress(d, d.stops[0]!).address).toBe(d.students[0]!.school);
    expect(schoolStopAddress(d, d.stops[4]!).address).toBe(d.students[0]!.home);
  });
  it("rejects a drop-off before pickup and duplicate or missing stops", () => {
    const d = details(2);
    d.stops.reverse();
    expect(schoolRouteIssue(d)).toMatch(/pickup/);
    d.stops = schoolRouteStops(d.students).slice(1);
    expect(schoolRouteIssue(d)).not.toBeNull();
  });
  it("rejects impossible dates, inverted windows and an invalid time zone", () => {
    const d = details(2);
    d.startDate = "2026-02-30";
    expect(schoolRouteIssue(d)).toMatch(/date/);
    d.startDate = "2026-12-01";
    d.endTime = "06:00";
    expect(schoolRouteIssue(d)).toMatch(/times/);
    d.timeZone = "Invalid";
    expect(schoolRouteIssue(d)).toMatch(/zone/);
  });
  it("does not convert a malformed server projection to an empty list", () => {
    expect(() => readSchoolRoutes(null)).toThrow();
    expect(readSchoolRoutes([])).toEqual([]);
    expect(() =>
      readSchoolRoutes([
        {
          route_id: "x",
          tenant_id: "t",
          revision: 1,
          state: "assigned",
          details: { ...details(1), students: [{}] },
        },
      ]),
    ).toThrow();
  });
});
