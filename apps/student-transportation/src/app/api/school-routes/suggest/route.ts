import { NextResponse } from "next/server";
import {
  createAuthenticatedSupabaseClient,
  readSchoolRoutes,
  schoolStopAddress,
} from "@esh-platform/supabase";
import { uuid } from "../../../../lib/geography";
import {
  resolveSchoolAddresses,
  SchoolGeographyFailure,
} from "../../../../lib/school-route-geography";
import { schoolOrderPreview } from "../../../../lib/school-order-preview";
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
    const text = await request.text();
    if (text.length > 2000) return reply({ message: "Invalid request." }, 400);
    const body: unknown = JSON.parse(text);
    if (
      !body ||
      typeof body !== "object" ||
      !("tenantId" in body) ||
      !("routeId" in body) ||
      !("revision" in body) ||
      !uuid(body.tenantId) ||
      !uuid(body.routeId) ||
      typeof body.revision !== "number" ||
      !Number.isInteger(body.revision) ||
      body.revision < 1
    )
      return reply({ message: "Choose a saved route." }, 400);
    const client = createAuthenticatedSupabaseClient(bearer.slice(7));
    const user = await client.auth.getUser();
    if (user.error || !user.data.user?.email_confirmed_at)
      return reply({ message: "Verified sign-in required." }, 401);
    const result = await client.rpc("school_route_workspace", { t: body.tenantId });
    if (result.error) return reply({ message: "Staff access required." }, 403);
    const route = readSchoolRoutes((result.data as { routes?: unknown })?.routes).find(
      (r) => r.route_id === body.routeId && r.tenant_id === body.tenantId,
    );
    if (!route) return reply({ message: "Route unavailable." }, 404);
    if (route.revision !== body.revision)
      return reply({ message: "Route changed. Refresh routes before suggesting." }, 409);
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!token) return reply({ message: "Mapping unavailable." }, 503);
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(45000)]);
    const stops = await resolveSchoolAddresses(
      route.details.stops.map((s) => schoolStopAddress(route.details, s).address),
      token,
      signal,
      origin,
    );
    const suggestion = await schoolOrderPreview(route.details, stops, token, signal, origin);
    return reply({ revision: route.revision, ...suggestion });
  } catch (error) {
    if (error instanceof SchoolGeographyFailure)
      return reply({ message: error.message }, error.status);
    return reply({ message: "Stop-order suggestion unavailable. Try again." }, 503);
  }
}
