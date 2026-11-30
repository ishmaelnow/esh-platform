export type SchoolRouteStudent = {
  id: string;
  name: string;
  home: string;
  school: string;
  requirements: string;
};
export type SchoolRouteStop = { studentId: string; kind: "pickup" | "dropoff" };
export type SchoolRouteDetails = {
  name: string;
  direction: "morning" | "return";
  timeZone: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  weekdays: number[];
  students: SchoolRouteStudent[];
  stops: SchoolRouteStop[];
  notes: string;
};
export type SchoolRoute = {
  route_id: string;
  tenant_id: string;
  revision: number;
  state: "draft" | "assigned" | "archived";
  driver_profile_id: string | null;
  vehicle_id: string | null;
  details: SchoolRouteDetails;
  vehicle_label?: string;
};
export type SchoolRouteWorkspace = {
  routes: SchoolRoute[];
  drivers: { id: string; name: string; willing: boolean }[];
  vehicles: { id: string; name: string }[];
};
export const SCHOOL_WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export function schoolRouteStops(students: SchoolRouteStudent[]): SchoolRouteStop[] {
  return (["pickup", "dropoff"] as const).flatMap((kind) =>
    students.map((s) => ({ studentId: s.id, kind })),
  );
}
export function schoolStopAddress(route: SchoolRouteDetails, stop: SchoolRouteStop) {
  const student = route.students.find((s) => s.id === stop.studentId);
  if (!student) throw Error("Student unavailable for this stop.");
  const home = (stop.kind === "pickup") === (route.direction === "morning");
  return { student, address: home ? student.home : student.school };
}
export function schoolRouteIssue(d: SchoolRouteDetails): string | null {
  if (!d.name.trim()) return "Enter a route name.";
  try {
    new Intl.DateTimeFormat("en", { timeZone: d.timeZone });
  } catch {
    return "Choose a valid time zone.";
  }
  const date = (v: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0, 10) === v;
  if (!date(d.startDate) || !date(d.endDate) || d.endDate < d.startDate)
    return "Enter the service date range.";
  const time = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
  if (!time(d.startTime) || !time(d.endTime) || d.endTime <= d.startTime)
    return "Enter the start and finish times for this journey.";
  if (!d.weekdays.length || d.weekdays.some((v) => !Number.isInteger(v) || v < 1 || v > 7))
    return "Select service days.";
  if (!d.students.length) return "Add students to this route.";
  const ids = new Set<string>();
  for (const s of d.students) {
    if (!s.name.trim() || s.home.trim().length < 5 || s.school.trim().length < 5)
      return "Enter each student's name, home and school address.";
    if (ids.has(s.id)) return "Student identifiers must be distinct.";
    ids.add(s.id);
  }
  const pickups = new Set<string>(),
    drops = new Set<string>();
  for (const stop of d.stops) {
    if (!ids.has(stop.studentId)) return "A stop refers to a removed student.";
    if (stop.kind === "pickup") {
      if (pickups.has(stop.studentId)) return "Each student needs one pickup.";
      pickups.add(stop.studentId);
    } else {
      if (!pickups.has(stop.studentId) || drops.has(stop.studentId))
        return "Each pickup must come before that student's drop-off.";
      drops.add(stop.studentId);
    }
  }
  return pickups.size === ids.size && drops.size === ids.size
    ? null
    : "Every student needs a pickup and drop-off.";
}

// Reject malformed projections instead of treating a load failure as an empty assignment list.
export function readSchoolRoutes(value: unknown): SchoolRoute[] {
  if (!Array.isArray(value)) throw Error("School routes unavailable.");
  for (const r of value as SchoolRoute[]) {
    if (
      !r ||
      typeof r.route_id !== "string" ||
      typeof r.tenant_id !== "string" ||
      !Number.isInteger(r.revision) ||
      !["draft", "assigned", "archived"].includes(r.state) ||
      !r.details ||
      !Array.isArray(r.details.students) ||
      !Array.isArray(r.details.stops) ||
      !Array.isArray(r.details.weekdays) ||
      typeof r.details.name !== "string" ||
      typeof r.details.notes !== "string" ||
      typeof r.details.timeZone !== "string" ||
      typeof r.details.startDate !== "string" ||
      typeof r.details.endDate !== "string" ||
      typeof r.details.startTime !== "string" ||
      typeof r.details.endTime !== "string" ||
      !["morning", "return"].includes(r.details.direction) ||
      r.details.students.some(
        (s) =>
          !s || [s.id, s.name, s.home, s.school, s.requirements].some((v) => typeof v !== "string"),
      ) ||
      r.details.stops.some(
        (s) => !s || typeof s.studentId !== "string" || !["pickup", "dropoff"].includes(s.kind),
      ) ||
      schoolRouteIssue(r.details)
    )
      throw Error("School routes unavailable.");
  }
  return value as SchoolRoute[];
}
