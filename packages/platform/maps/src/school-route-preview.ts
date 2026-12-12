import { validCoordinates } from "./index";
import type { StudentStop, StudentRoadRoute } from "./student-geography";
export type SchoolRoutePreview = { stops: StudentStop[]; route: StudentRoadRoute };
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
export function schoolRouteMapError(value: unknown) {
  const message = object(value) && typeof value.message === "string" ? value.message : "";
  const fixed = [
    "Sign in again.",
    "Verified sign-in required.",
    "Staff access required.",
    "Route unavailable.",
    "Mapping unavailable.",
    "School routes unavailable.",
    "Road routing unavailable. Please retry.",
    "No driving route was found for these stops. Review their street addresses.",
  ];
  if (
    fixed.includes(message) ||
    /^No precise street address was found for stop [1-9]\d{0,4}\. Edit that address and select a suggestion\.$/.test(
      message,
    ) ||
    /^Address lookup unavailable for stop [1-9]\d{0,4}\. Try again\.$/.test(message)
  )
    return message;
  return "Map preview unavailable. Please retry.";
}
export function readSchoolRoutePreview(value: unknown): SchoolRoutePreview {
  if (
    !object(value) ||
    !Array.isArray(value.stops) ||
    value.stops.length < 2 ||
    value.stops.some(
      (s: unknown) =>
        !object(s) || typeof s.address !== "string" || !validCoordinates(s.latitude, s.longitude),
    ) ||
    !object(value.route) ||
    !object(value.route.geometry) ||
    value.route.geometry.type !== "LineString" ||
    !Array.isArray(value.route.geometry.coordinates) ||
    value.route.geometry.coordinates.length < 2 ||
    value.route.geometry.coordinates.some(
      (p: unknown) => !Array.isArray(p) || p.length !== 2 || !validCoordinates(p[1], p[0]),
    ) ||
    typeof value.route.distanceMeters !== "number" ||
    !Number.isFinite(value.route.distanceMeters) ||
    value.route.distanceMeters < 0 ||
    typeof value.route.durationSeconds !== "number" ||
    !Number.isFinite(value.route.durationSeconds) ||
    value.route.durationSeconds < 0 ||
    (value.route.roadPointOffsets !== undefined &&
      (!Array.isArray(value.route.roadPointOffsets) ||
        value.route.roadPointOffsets.some(
          (offset: unknown) =>
            !object(offset) ||
            typeof offset.stopIndex !== "number" ||
            !Number.isInteger(offset.stopIndex) ||
            offset.stopIndex < 0 ||
            offset.stopIndex >= (value.stops as unknown[]).length ||
            typeof offset.distanceMeters !== "number" ||
            !Number.isFinite(offset.distanceMeters) ||
            offset.distanceMeters <= 100,
        )))
  )
    throw Error("Map preview unavailable. Please retry.");
  return value as unknown as SchoolRoutePreview;
}
