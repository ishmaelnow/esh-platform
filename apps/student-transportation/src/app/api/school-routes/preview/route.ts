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
    for (const stop of route.details.stops) {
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
        const response = await fetch(url, {
          cache: "no-store",
          signal,
          headers: { Referer: origin },
        });
        if (!response.ok) throw Error("Mapping unavailable");
        const data = (await response.json()) as {
          features?: { geometry?: { coordinates?: number[] } }[];
        };
        const [longitude, latitude] = data.features?.[0]?.geometry?.coordinates ?? [];
        if (!validCoordinates(latitude, longitude)) throw Error("Address unavailable");
        point = await resolveStudentStop(
          address,
          { latitude, longitude: longitude! },
          "",
          token,
          signal,
          origin,
        );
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
      const part = await studentRoadRoute(stops.slice(i, i + 21), token, signal, origin);
      combined.geometry.coordinates.push(
        ...(i ? part.geometry.coordinates.slice(1) : part.geometry.coordinates),
      );
      combined.distanceMeters += part.distanceMeters;
      combined.durationSeconds += part.durationSeconds;
    }
    return reply({ stops, route: combined });
  } catch {
    return reply(
      { message: "Map preview unavailable. Check saved street addresses and retry." },
      400,
    );
  }
}
