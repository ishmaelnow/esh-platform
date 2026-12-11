"use client";
import { useEffect, useRef, useState } from "react";
import { StudentRouteMap } from "@esh-platform/maps/client";
import { SchoolRoadPointNotice } from "./SchoolRoadPointNotice";
import type { PlatformSupabaseClient, SchoolRoute } from "@esh-platform/supabase";
import {
  readSchoolRoutePreview,
  schoolRouteMapError,
  type SchoolRoutePreview,
} from "../lib/route-map";

export function SchoolRouteMapPreview({
  client,
  route,
  disabled,
}: {
  client: PlatformSupabaseClient;
  route: SchoolRoute;
  disabled: boolean;
}) {
  const [state, setState] = useState<"closed" | "loading" | "ready" | "error">("closed");
  const [preview, setPreview] = useState<SchoolRoutePreview | null>(null);
  const [error, setError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const request = useRef(0),
    controller = useRef<AbortController | null>(null);
  const pending = useRef(false);
  const estimatedStops =
    preview?.stops.flatMap((stop, index) =>
      stop.accuracy === "interpolated" ? [index + 1] : [],
    ) ?? [];
  useEffect(() => {
    setState("closed");
    setPreview(null);
    setError("");
    pending.current = false;
    return () => {
      request.current++;
      controller.current?.abort();
    };
  }, [client, route.route_id, route.revision, route.tenant_id]);
  useEffect(() => {
    if (state !== "closed") panel.current?.scrollIntoView({ block: "nearest" });
  }, [state]);
  async function show() {
    if (pending.current || disabled) return;
    pending.current = true;
    const current = ++request.current;
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    const timeout = setTimeout(() => next.abort(), 55000);
    setState("loading");
    setPreview(null);
    setError("");
    try {
      if (!process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) throw Error("Mapping unavailable.");
      const auth = await client.auth.getSession();
      if (current !== request.current || next.signal.aborted) return;
      if (auth.error || !auth.data.session) throw Error("Sign in again.");
      const response = await fetch("/api/school-routes/preview", {
        method: "POST",
        signal: next.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.data.session.access_token}`,
        },
        body: JSON.stringify({ tenantId: route.tenant_id, routeId: route.route_id }),
      });
      const result: unknown = await response.json();
      if (current !== request.current) return;
      if (!response.ok) throw Error(schoolRouteMapError(result));
      setPreview(readSchoolRoutePreview(result));
      setState("ready");
    } catch (failure) {
      if (current !== request.current) return;
      setError(schoolRouteMapError({ message: failure instanceof Error ? failure.message : "" }));
      setState("error");
    } finally {
      clearTimeout(timeout);
      if (current === request.current) pending.current = false;
    }
  }
  return (
    <div className="school-route-map">
      <button
        type="button"
        className="secondary"
        disabled={disabled || state === "loading"}
        onClick={() => void show()}
      >
        {state === "loading"
          ? "Loading route map…"
          : state === "error"
            ? "Retry route map"
            : "Show route map"}
      </button>
      {state !== "closed" ? (
        <div
          ref={panel}
          role="region"
          aria-label={`${route.details.name} map preview`}
          aria-busy={state === "loading"}
        >
          {state === "loading" ? <p role="status">Loading route map…</p> : null}
          {state === "error" ? <p role="alert">{error} Your saved route has not changed.</p> : null}
          {state === "ready" && estimatedStops.length ? (
            <p role="status">
              Estimated street positions at stops: {estimatedStops.join(", ")}. Confirm exact
              pickup/drop-off locations before service.
            </p>
          ) : null}
          {state === "ready" && preview && process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ? (
            <>
              <SchoolRoadPointNotice preview={preview} />
              <StudentRouteMap
                stops={preview.stops}
                route={preview.route}
                accessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
                caption="Proposed journey in your saved stop order. Map coordinates are navigation suggestions, not a physical stop inspection."
              />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
