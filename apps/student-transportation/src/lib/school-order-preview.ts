import { studentRoadRoute, type StudentStop, type StudentRoadRoute } from "@esh-platform/maps";
import {
  schoolRouteIssue,
  type SchoolRouteDetails,
  type SchoolRouteStop,
} from "@esh-platform/supabase";
import { SchoolGeographyFailure } from "./school-route-geography";
import { suggestWindowOrder } from "./school-stop-order";

async function road(stops: StudentStop[], token: string, signal: AbortSignal, origin: string) {
  const route: StudentRoadRoute = {
    geometry: { type: "LineString", coordinates: [] },
    distanceMeters: 0,
    durationSeconds: 0,
  };
  for (let i = 0; i < stops.length - 1; i += 20) {
    let part: StudentRoadRoute;
    try {
      part = await studentRoadRoute(
        stops.slice(i, i + 21),
        token,
        signal,
        origin,
        "planning_preview",
      );
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "No road route sufficiently close to the selected stops"
      )
        throw new SchoolGeographyFailure(
          "No driving route was found for these stops. Review their street addresses.",
          422,
        );
      throw new SchoolGeographyFailure("Road routing unavailable. Please retry.", 503);
    }
    route.geometry.coordinates.push(
      ...(i ? part.geometry.coordinates.slice(1) : part.geometry.coordinates),
    );
    route.distanceMeters += part.distanceMeters;
    route.durationSeconds += part.durationSeconds;
    route.roadPointOffsets ??= [];
    for (const offset of part.roadPointOffsets ?? []) {
      if (!route.roadPointOffsets.some((v) => v.stopIndex === i + offset.stopIndex))
        route.roadPointOffsets.push({ ...offset, stopIndex: i + offset.stopIndex });
    }
  }
  return { stops, route };
}

async function matrix(stops: StudentStop[], token: string, signal: AbortSignal, origin: string) {
  const url = new URL(
    `https://api.mapbox.com/directions-matrix/v1/mapbox/driving/${stops.map((s) => `${s.longitude},${s.latitude}`).join(";")}`,
  );
  Object.entries({
    access_token: token,
    annotations: "duration",
    approaches: stops.map(() => "curb").join(";"),
  }).forEach(([k, v]) => url.searchParams.set(k, v));
  const response = await fetch(url, { signal, cache: "no-store", headers: { Referer: origin } });
  if (!response.ok)
    throw new SchoolGeographyFailure("Stop-order suggestion unavailable. Try again.", 503);
  const data: unknown = await response.json();
  if (
    !data ||
    typeof data !== "object" ||
    !("code" in data) ||
    data.code !== "Ok" ||
    !("durations" in data) ||
    !Array.isArray(data.durations) ||
    data.durations.length !== stops.length ||
    data.durations.some(
      (row) =>
        !Array.isArray(row) ||
        row.length !== stops.length ||
        row.some(
          (v: unknown) => v !== null && (typeof v !== "number" || !Number.isFinite(v) || v < 0),
        ),
    )
  )
    throw new SchoolGeographyFailure("Stop-order suggestion unavailable. Try again.", 503);
  return data.durations as (number | null)[][];
}

export async function schoolOrderPreview(
  details: SchoolRouteDetails,
  stops: StudentStop[],
  token: string,
  signal: AbortSignal,
  origin: string,
) {
  // Planning previews disclose road-point offsets without changing or approving saved addresses.
  const current = await road(stops, token, signal, origin);
  const order = details.stops.map((_, i) => i);
  for (let start = 0; start < order.length - 1; start += 6) {
    signal.throwIfAborted();
    const window = order.slice(start, start + 12);
    const durations = await matrix(
      window.map((i) => stops[i]!),
      token,
      signal,
      origin,
    );
    let positions: number[];
    try {
      positions = suggestWindowOrder(
        window.map((i) => details.stops[i]!),
        durations,
      );
    } catch {
      throw new SchoolGeographyFailure(
        "No reachable stop order was found. Keep the current order or review the stops.",
        422,
      );
    }
    order.splice(start, window.length, ...positions.map((i) => window[i]!));
    if (start + 12 >= order.length) break;
  }
  const candidate: SchoolRouteStop[] = order.map((i) => details.stops[i]!);
  if (schoolRouteIssue({ ...details, stops: candidate })) throw Error("Invalid suggested order");
  const differs = order.some((i, index) => i !== index);
  const proposal = differs
    ? await road(
        order.map((i) => stops[i]!),
        token,
        signal,
        origin,
      )
    : current;
  // Matrix paths can differ from full-route approaches/headings. Compare actual full routes;
  // retain current order if the final candidate is not faster, regardless of matrix score.
  const improved = differs && proposal.route.durationSeconds < current.route.durationSeconds;
  return {
    improved,
    method: details.stops.length <= 12 ? "exact-window" : "overlapping-windows",
    order: improved ? candidate : details.stops,
    current,
    suggested: improved ? proposal : current,
  };
}
