import { NextResponse } from "next/server";
import {
  createAuthenticatedSupabaseClient,
  readSchoolRoutes,
  schoolStopAddress,
} from "@esh-platform/supabase";
import {
  resolveStudentStop,
  studentRoadRoute,
  validCoordinates,
  type StudentStop,
  type StudentRoadRoute,
} from "@esh-platform/maps";
import { uuid } from "../../../../lib/geography";
const reply = (value: object, status = 200) =>
  NextResponse.json(value, { status, headers: { "Cache-Control": "no-store" } });
class PreviewFailure extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function POST(request: Request) {
  if (process.env.NEXT_PUBLIC_STUDENT_ENROLLMENT_ENABLED !== "true")
    return reply({ message: "School routes unavailable." }, 503);
  const origin = new URL(request.url).origin;
  if (request.headers.get("origin") && request.headers.get("origin") !== origin)
    return reply({ message: "Request denied." }, 403);
  const bearer = request.headers.get("authorization");
  if (!bearer?.startsWith("Bearer ")) return reply({ message: "Sign in again." }, 401);
  try {
    if (Number(request.headers.get("content-length")) > 2000)
      return reply({ message: "Invalid request." }, 400);
    const bodyText = await request.text();
    if (bodyText.length > 2000) return reply({ message: "Invalid request." }, 400);
    const body: unknown = JSON.parse(bodyText);
    if (
      !body ||
      typeof body !== "object" ||
      !("tenantId" in body) ||
      !("routeId" in body) ||
      !uuid(body.tenantId) ||
      !uuid(body.routeId)
    )
      return reply({ message: "Choose a saved route." }, 400);
    const client = createAuthenticatedSupabaseClient(bearer.slice(7));
    const user = await client.auth.getUser();
    if (user.error || !user.data.user?.email_confirmed_at)
      return reply({ message: "Verified sign-in required." }, 401);
    const result = await client.rpc("school_route_workspace", { t: body.tenantId });
    if (result.error) return reply({ message: "Staff access required." }, 403);
    const data = result.data as { routes?: unknown };
    const route = readSchoolRoutes(data.routes).find((r) => r.route_id === body.routeId);
    if (!route) return reply({ message: "Route unavailable." }, 404);
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!token) return reply({ message: "Mapping unavailable." }, 503);
    const signal = AbortSignal.timeout(45000),
      cache = new Map<string, StudentStop>();
    const stops: StudentStop[] = [];
    for (const [index, stop] of route.details.stops.entries()) {
      const { address } = schoolStopAddress(route.details, stop);
      let point = cache.get(address);
      if (!point) {
        const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
        Object.entries({
          q: address,
          access_token: token,
          country: "us",
          types: "address",
          autocomplete: "false",
          limit: "1",
          permanent: "true",
        }).forEach(([k, v]) => url.searchParams.set(k, v));
        let response: Response;
        try {
          response = await fetch(url, {
            cache: "no-store",
            signal,
            headers: { Referer: origin },
          });
        } catch {
          throw new PreviewFailure(
            `Address lookup unavailable for stop ${index + 1}. Try again.`,
            503,
          );
        }
        if (!response.ok)
          throw new PreviewFailure(
            `Address lookup unavailable for stop ${index + 1}. Try again.`,
            503,
          );
        const data = (await response.json()) as {
          features?: { geometry?: { coordinates?: number[] } }[];
        };
        const [longitude, latitude] = data.features?.[0]?.geometry?.coordinates ?? [];
        if (!validCoordinates(latitude, longitude))
          throw new PreviewFailure(
            `No precise street address was found for stop ${index + 1}. Edit that address and select a suggestion.`,
            422,
          );
        try {
          point = await resolveStudentStop(
            address,
            { latitude, longitude: longitude! },
            "",
            token,
            signal,
            origin,
            "booking_preview",
          );
        } catch (error) {
          if (
            error instanceof Error &&
            error.message ===
              "Select a precise street address; broad or uncertain locations cannot be used"
          )
            throw new PreviewFailure(
              `No precise street address was found for stop ${index + 1}. Edit that address and select a suggestion.`,
              422,
            );
          throw new PreviewFailure(
            `Address lookup unavailable for stop ${index + 1}. Try again.`,
            503,
          );
        }
        cache.set(address, point);
      }
      stops.push(point);
    }
    // Provider waypoint limits are handled in overlapping chunks, never by imposing a student cap.
    const combined: StudentRoadRoute = {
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
          throw new PreviewFailure(
            "No driving route was found for these stops. Review their street addresses.",
            422,
          );
        throw new PreviewFailure("Road routing unavailable. Please retry.", 503);
      }
      combined.geometry.coordinates.push(
        ...(i ? part.geometry.coordinates.slice(1) : part.geometry.coordinates),
      );
      combined.distanceMeters += part.distanceMeters;
      combined.durationSeconds += part.durationSeconds;
      combined.roadPointOffsets ??= [];
      for (const offset of part.roadPointOffsets ?? []) {
        if (!combined.roadPointOffsets.some((v) => v.stopIndex === i + offset.stopIndex))
          combined.roadPointOffsets.push({ ...offset, stopIndex: i + offset.stopIndex });
      }
    }
    return reply({ stops, route: combined });
  } catch (error) {
    if (error instanceof PreviewFailure) return reply({ message: error.message }, error.status);
    return reply(
      { message: "Map preview unavailable. Check saved street addresses and retry." },
      400,
    );
  }
}
