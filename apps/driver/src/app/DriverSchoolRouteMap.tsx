"use client";
import { useEffect, useRef, useState } from "react";
import { StudentRouteMap } from "@esh-platform/maps/client";
import {
  readSchoolRoutePreview,
  schoolRouteMapError,
  type SchoolRoutePreview,
} from "@esh-platform/maps";
import type { PlatformSupabaseClient, SchoolRoute } from "@esh-platform/supabase";

export function DriverSchoolRouteMap({
  client,
  route,
  journeyId,
}: {
  client: PlatformSupabaseClient;
  route: SchoolRoute;
  journeyId?: string;
}) {
  const [preview, setPreview] = useState<SchoolRoutePreview | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const generation = useRef(0),
    controller = useRef<AbortController | null>(null),
    pending = useRef(false);
  useEffect(() => {
    setPreview(null);
    setError("");
    setBusy(false);
    pending.current = false;
    return () => {
      generation.current++;
      controller.current?.abort();
    };
  }, [client, route.route_id, route.revision, route.tenant_id, journeyId]);
  async function show() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setPreview(null);
    const version = ++generation.current,
      abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 55000);
    try {
      if (!process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) throw Error("Mapping unavailable.");
      const auth = await client.auth.getSession();
      if (auth.error || !auth.data.session) throw Error("Sign in again.");
      if (version !== generation.current) return;
      const response = await fetch("/api/school-routes/preview", {
        method: "POST",
        signal: abort.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.data.session.access_token}`,
        },
        body: JSON.stringify({
          routeId: route.route_id,
          revision: route.revision,
          ...(journeyId ? { journeyId } : {}),
        }),
      });
      const data: unknown = await response.json();
      if (version !== generation.current) return;
      if (!response.ok) {
        const message = data && typeof data === "object" && "message" in data ? data.message : null;
        throw Error(
          message === "Route changed. Refresh school routes." ||
            message === "School assignments unavailable. Refresh school routes."
            ? message
            : schoolRouteMapError(data),
        );
      }
      const parsed = readSchoolRoutePreview(data);
      if (parsed.stops.length !== route.details.stops.length) throw Error("Invalid map");
      setPreview(parsed);
    } catch (failure) {
      if (version === generation.current)
        setError(
          failure instanceof Error &&
            [
              "Route changed. Refresh school routes.",
              "School assignments unavailable. Refresh school routes.",
            ].includes(failure.message)
            ? failure.message
            : schoolRouteMapError({ message: failure instanceof Error ? failure.message : "" }),
        );
    } finally {
      clearTimeout(timeout);
      if (version === generation.current) {
        setBusy(false);
        pending.current = false;
      }
    }
  }
  return (
    <section aria-label={`${route.details.name} route map`} aria-busy={busy}>
      <button type="button" className="secondary" disabled={busy} onClick={() => void show()}>
        {busy ? "Loading route map…" : error ? "Retry route map" : "Show route map"}
      </button>
      {error ? <p role="alert">{error}</p> : null}
      {preview ? (
        <>
          {preview.stops.some((s) => s.accuracy === "interpolated") ? (
            <p>Some stop positions are estimated. Confirm exact pickup and drop-off locations.</p>
          ) : null}
          {preview.route.roadPointOffsets?.length ? (
            <div role="status">
              <p>Approximate road access. Your assigned addresses have not changed.</p>
              <ul>
                {preview.route.roadPointOffsets.map((o) => (
                  <li key={o.stopIndex}>
                    Stop {o.stopIndex + 1}: the driving route is {o.distanceMeters} metres from the
                    mapped address point. Confirm the actual entrance before service.
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ? (
            <StudentRouteMap
              stops={preview.stops}
              route={preview.route}
              accessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
              numbered
              caption="Assigned stop order set by your company. This map does not start a trip or change your assignment."
            />
          ) : null}
        </>
      ) : null}
    </section>
  );
}
