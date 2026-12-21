import { NextResponse } from "next/server";
import {
  createAuthenticatedSupabaseClient,
  readSchoolRoutes,
  readSchoolJourneyDay,
  schoolStopAddress,
} from "@esh-platform/supabase";
import { schoolRoadPreview, SchoolGeographyFailure } from "@esh-platform/maps";
const reply = (value: object, status = 200) =>
  NextResponse.json(value, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  if (request.headers.get("origin") && request.headers.get("origin") !== origin)
    return reply({ message: "Request denied." }, 403);
  const bearer = request.headers.get("authorization");
  if (!bearer?.startsWith("Bearer ")) return reply({ message: "Sign in again." }, 401);
  try {
    if (Number(request.headers.get("content-length")) > 2000)
      return reply({ message: "Invalid request." }, 400);
    const text = await request.text();
    if (text.length > 2000) return reply({ message: "Invalid request." }, 400);
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return reply({ message: "Invalid request." }, 400);
    }
    if (
      !body ||
      typeof body !== "object" ||
      !("routeId" in body) ||
      typeof body.routeId !== "string" ||
      !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.routeId) ||
      !("revision" in body) ||
      typeof body.revision !== "number" ||
      !Number.isInteger(body.revision) ||
      body.revision < 1
    )
      return reply({ message: "Choose an assigned route." }, 400);
    const client = createAuthenticatedSupabaseClient(bearer.slice(7));
    const user = await client.auth.getUser();
    if (user.error || !user.data.user?.email_confirmed_at)
      return reply({ message: "Verified sign-in required." }, 401);
    if ("journeyId" in body) {
      if (
        typeof body.journeyId !== "string" ||
        !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.journeyId)
      )
        return reply({ message: "Invalid request." }, 400);
      const result = await client.rpc("my_school_journeys");
      if (result.error)
        return reply({ message: "School assignments unavailable. Refresh school routes." }, 403);
      const journey = readSchoolJourneyDay(result.data).journeys.find(
        (j) => j.journey_id === body.journeyId && j.route_id === body.routeId,
      );
      if (!journey) return reply({ message: "Route unavailable." }, 404);
      if (journey.route_revision !== body.revision)
        return reply({ message: "Route changed. Refresh school routes." }, 409);
      const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
      if (!token) return reply({ message: "Mapping unavailable." }, 503);
      return reply(
        await schoolRoadPreview(
          journey.details.stops.map((s) => schoolStopAddress(journey.details, s).address),
          token,
          AbortSignal.any([request.signal, AbortSignal.timeout(45000)]),
          origin,
        ),
      );
    }
    const result = await client.rpc("my_driver_school_routes");
    if (result.error)
      return reply({ message: "School assignments unavailable. Refresh school routes." }, 403);
    const route = readSchoolRoutes((result.data as { routes?: unknown })?.routes).find(
      (r) => r.route_id === body.routeId && r.state === "assigned",
    );
    if (!route) return reply({ message: "Route unavailable." }, 404);
    if (route.revision !== body.revision)
      return reply({ message: "Route changed. Refresh school routes." }, 409);
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!token) return reply({ message: "Mapping unavailable." }, 503);
    const preview = await schoolRoadPreview(
      route.details.stops.map((s) => schoolStopAddress(route.details, s).address),
      token,
      AbortSignal.any([request.signal, AbortSignal.timeout(45000)]),
      origin,
    );
    return reply(preview);
  } catch (error) {
    if (error instanceof SchoolGeographyFailure)
      return reply({ message: error.message }, error.status);
    return reply({ message: "Map preview unavailable. Please retry." }, 503);
  }
}
