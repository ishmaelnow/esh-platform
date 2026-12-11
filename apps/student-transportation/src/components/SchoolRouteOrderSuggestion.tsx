"use client";
import { useEffect, useRef, useState } from "react";
import { StudentRouteMap } from "@esh-platform/maps/client";
import { SchoolRoadPointNotice } from "./SchoolRoadPointNotice";
import {
  schoolRouteIssue,
  schoolStopAddress,
  type PlatformSupabaseClient,
  type SchoolRoute,
  type SchoolRouteStop,
} from "@esh-platform/supabase";
import {
  readSchoolRoutePreview,
  schoolRouteMapError,
  type SchoolRoutePreview,
} from "../lib/route-map";

type Comparison = {
  order: SchoolRouteStop[];
  current: SchoolRoutePreview;
  suggested: SchoolRoutePreview;
  improved: boolean;
};
export function SchoolRouteOrderSuggestion({
  client,
  route,
  unchanged,
  disabled,
  onApply,
}: {
  client: PlatformSupabaseClient;
  route: SchoolRoute;
  unchanged: boolean;
  disabled: boolean;
  onApply: (stops: SchoolRouteStop[]) => void;
}) {
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const controller = useRef<AbortController | null>(null);
  const generation = useRef(0);
  useEffect(() => {
    generation.current++;
    controller.current?.abort();
    setComparison(null);
    setBusy(false);
    setMessage("");
    return () => {
      generation.current++;
      controller.current?.abort();
    };
  }, [client, route.route_id, route.revision, route.tenant_id, unchanged]);
  async function suggest() {
    if (busy || disabled || !unchanged) return;
    const version = ++generation.current;
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 55000);
    setBusy(true);
    setMessage("");
    setComparison(null);
    try {
      const auth = await client.auth.getSession();
      if (auth.error || !auth.data.session) throw Error("Sign in again.");
      if (version !== generation.current) return;
      const response = await fetch("/api/school-routes/suggest", {
        method: "POST",
        signal: abort.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.data.session.access_token}`,
        },
        body: JSON.stringify({
          tenantId: route.tenant_id,
          routeId: route.route_id,
          revision: route.revision,
        }),
      });
      const raw: unknown = await response.json();
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw Error("Invalid comparison");
      const result = raw as Record<string, unknown>;
      if (version !== generation.current) return;
      if (!response.ok) {
        const fixed = [
          "Route changed. Refresh routes before suggesting.",
          "No reachable stop order was found. Keep the current order or review the stops.",
        ];
        throw Error(
          typeof result.message === "string" && fixed.includes(result.message)
            ? result.message
            : schoolRouteMapError(result),
        );
      }
      if (
        result.revision !== route.revision ||
        typeof result.improved !== "boolean" ||
        !Array.isArray(result.order) ||
        result.order.length !== route.details.stops.length ||
        result.order.some(
          (s: unknown) =>
            !s ||
            typeof s !== "object" ||
            !("studentId" in s) ||
            typeof s.studentId !== "string" ||
            !("kind" in s) ||
            (s.kind !== "pickup" && s.kind !== "dropoff"),
        ) ||
        schoolRouteIssue({ ...route.details, stops: result.order as SchoolRouteStop[] })
      )
        throw Error("Invalid comparison");
      const current = readSchoolRoutePreview(result.current),
        suggested = readSchoolRoutePreview(result.suggested);
      if (
        current.stops.length !== result.order.length ||
        suggested.stops.length !== result.order.length ||
        (result.improved && suggested.route.durationSeconds >= current.route.durationSeconds)
      )
        throw Error("Invalid comparison");
      setComparison({
        order: result.order as SchoolRouteStop[],
        current,
        suggested,
        improved: result.improved,
      });
    } catch (error) {
      if (version === generation.current)
        setMessage(
          error instanceof Error &&
            /^(Sign in again\.|Route changed\.|No reachable|No driving route|No precise street address|Address lookup|Staff access|Verified sign-in|Mapping unavailable)/.test(
              error.message,
            )
            ? error.message
            : "Stop-order suggestion unavailable. Try again.",
        );
    } finally {
      clearTimeout(timeout);
      if (version === generation.current) setBusy(false);
    }
  }
  function list(order: SchoolRouteStop[]) {
    return (
      <ol>
        {order.map((s) => {
          const item = schoolStopAddress(route.details, s);
          return (
            <li key={`${s.studentId}:${s.kind}`}>
              {s.kind === "pickup" ? "Pick up" : "Drop off"} {item.student.name}
              <p>{item.address}</p>
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <section aria-label="Stop-order suggestion">
      <button
        type="button"
        className="secondary"
        disabled={disabled || busy || !unchanged}
        onClick={() => void suggest()}
      >
        {busy ? "Comparing stop orders…" : "Suggest stop order"}
      </button>
      {!unchanged ? <p>Save your edits before comparing stop orders.</p> : null}
      <p>
        Optional driving-time comparison. Review school arrival times, student needs and vehicle
        capacity. Estimates exclude Driver approach, live traffic and boarding time.
      </p>
      {message ? <p role="alert">{message} Your saved route has not changed.</p> : null}
      {comparison && unchanged ? (
        <div aria-label="Stop-order comparison">
          <h4>Current order · {(comparison.current.route.durationSeconds / 60).toFixed(1)} min</h4>
          {list(route.details.stops)}
          <SchoolRoadPointNotice preview={comparison.current} />
          {comparison.improved ? (
            <>
              <h4>
                Suggested order · {(comparison.suggested.route.durationSeconds / 60).toFixed(1)} min
              </h4>
              <p>
                Estimated saving:{" "}
                {(
                  (comparison.current.route.durationSeconds -
                    comparison.suggested.route.durationSeconds) /
                  60
                ).toFixed(1)}{" "}
                min. This is a suggestion, not a guarantee of the fastest possible route.
              </p>
              {list(comparison.order)}
              <SchoolRoadPointNotice preview={comparison.suggested} />
              {process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ? (
                <StudentRouteMap
                  stops={comparison.suggested.stops}
                  route={comparison.suggested.route}
                  accessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
                  caption="Suggested order. Confirm exact pickup and drop-off locations before service."
                />
              ) : null}
              <button type="button" disabled={disabled} onClick={() => onApply(comparison.order)}>
                Use suggested order
              </button>
              <p>Updates the editor only. Select Save route to confirm the change.</p>
            </>
          ) : (
            <p>No faster order was found. Keep your current order.</p>
          )}
          <button type="button" className="secondary" onClick={() => setComparison(null)}>
            Keep current order
          </button>
        </div>
      ) : null}
    </section>
  );
}
