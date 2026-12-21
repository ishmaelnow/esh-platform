import { readSchoolRoutes, type SchoolRouteDetails } from "./school-routes";
export type SchoolJourney = {
  journey_id: string;
  tenant_id: string;
  route_id: string;
  route_revision: number;
  driver_profile_id: string;
  vehicle_id: string;
  driver_label: string;
  vehicle_label: string;
  service_date: string;
  time_zone: string;
  details: SchoolRouteDetails;
  stop_states: ("pending" | "picked_up" | "dropped_off" | "absent")[];
  state: "in_progress" | "completed";
  revision: number;
  started_at: string;
  finished_at: string | null;
};
export type SchoolJourneyDay = {
  journeys: SchoolJourney[];
  startable: { route_id: string; route_revision: number; service_date: string }[];
};
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const date = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
export function readSchoolJourneys(value: unknown): SchoolJourney[] {
  if (!Array.isArray(value)) throw Error("Daily journeys unavailable. Refresh before retrying.");
  for (const raw of value as unknown[]) {
    if (
      !object(raw) ||
      [
        "journey_id",
        "tenant_id",
        "route_id",
        "driver_profile_id",
        "vehicle_id",
        "driver_label",
        "vehicle_label",
        "service_date",
        "time_zone",
        "started_at",
      ].some((k) => typeof raw[k] !== "string") ||
      !Number.isInteger(raw.route_revision) ||
      (raw.route_revision as number) < 1 ||
      !Number.isInteger(raw.revision) ||
      (raw.revision as number) < 1 ||
      !["in_progress", "completed"].includes(String(raw.state)) ||
      !Array.isArray(raw.stop_states)
    )
      throw Error("Daily journeys unavailable. Refresh before retrying.");
    const j = raw as unknown as SchoolJourney;
    readSchoolRoutes([
      {
        route_id: j.route_id,
        tenant_id: j.tenant_id,
        revision: j.route_revision,
        state: "assigned",
        details: j.details,
      },
    ]);
    if (
      !date(j.service_date) ||
      !Number.isFinite(Date.parse(j.started_at)) ||
      j.time_zone !== j.details.timeZone ||
      j.stop_states.length !== j.details.stops.length ||
      j.stop_states.some(
        (s, i) =>
          !(
            j.details.stops[i]?.kind === "pickup"
              ? ["pending", "picked_up", "absent"]
              : ["pending", "dropped_off", "absent"]
          ).includes(s),
      ) ||
      (j.state === "completed"
        ? j.stop_states.includes("pending") ||
          typeof j.finished_at !== "string" ||
          !Number.isFinite(Date.parse(j.finished_at)) ||
          Date.parse(j.finished_at) < Date.parse(j.started_at)
        : j.finished_at !== null)
    )
      throw Error("Daily journeys unavailable. Refresh before retrying.");
    for (const [i, stop] of j.details.stops.entries()) {
      if (stop.kind !== "dropoff") continue;
      const pickup = j.details.stops.findIndex(
        (s) => s.studentId === stop.studentId && s.kind === "pickup",
      );
      if (
        (j.stop_states[i] === "dropped_off" && j.stop_states[pickup] !== "picked_up") ||
        (j.stop_states[i] === "absent") !== (j.stop_states[pickup] === "absent")
      )
        throw Error("Daily journeys unavailable. Refresh before retrying.");
    }
  }
  return value as SchoolJourney[];
}
export function readSchoolJourneyDay(value: unknown): SchoolJourneyDay {
  if (
    !object(value) ||
    !Array.isArray(value.startable) ||
    value.startable.some(
      (v) =>
        !object(v) ||
        typeof v.route_id !== "string" ||
        !Number.isInteger(v.route_revision) ||
        (v.route_revision as number) < 1 ||
        typeof v.service_date !== "string" ||
        !date(v.service_date),
    )
  )
    throw Error("Daily journeys unavailable. Refresh before retrying.");
  return {
    journeys: readSchoolJourneys(value.journeys),
    startable: value.startable as SchoolJourneyDay["startable"],
  };
}
export function canRecordSchoolStop(j: SchoolJourney, index: number) {
  if (j.state !== "in_progress" || j.stop_states[index] !== "pending") return false;
  const stop = j.details.stops[index];
  if (!stop) return false;
  return (
    stop.kind === "pickup" ||
    j.stop_states[
      j.details.stops.findIndex((s) => s.studentId === stop.studentId && s.kind === "pickup")
    ] === "picked_up"
  );
}
export function schoolJourneyError(error: unknown) {
  const message = object(error) && typeof error.message === "string" ? error.message : "";
  const known = [
    "Assigned route unavailable",
    "Route changed. Refresh school routes",
    "This route does not serve today in its local time zone",
    "Today already has a journey with another Driver",
    "Finish your active school journey first",
    "Assigned vehicle is unavailable. Contact your company",
    "Assigned vehicle has an active school journey. Contact your company",
    "Daily journey unavailable",
    "Journey changed. Refresh before retrying",
    "Journey is already finished",
    "Resolve every student before finishing",
    "This stop is already recorded",
    "Record this student pickup before drop-off",
    "Retry details changed",
  ];
  return known.includes(message)
    ? message
    : "Daily journey action could not be confirmed. Your progress has not been reset; refresh before choosing another action.";
}
