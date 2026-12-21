"use client";
import { useEffect, useRef, useState } from "react";
import {
  readSchoolJourneys,
  schoolStopAddress,
  type PlatformSupabaseClient,
  type SchoolJourney,
} from "@esh-platform/supabase";
export function SchoolJourneyProgress({
  client,
  tenantId,
}: {
  client: PlatformSupabaseClient;
  tenantId: string;
}) {
  const [journeys, setJourneys] = useState<SchoolJourney[] | null>(null),
    [date, setDate] = useState(""),
    [message, setMessage] = useState("");
  const version = useRef(0);
  const [refreshTick, setRefreshTick] = useState(0);
  useEffect(() => {
    let alive = true;
    let controller: AbortController | null = null;
    setJourneys(null);
    setMessage("");
    const load = async () => {
      if (document.visibilityState !== "visible" || controller) return;
      const current = ++version.current;
      controller = new AbortController();
      const request = controller;
      const timeout = setTimeout(() => request.abort(), 10000);
      try {
        const result = await client
          .rpc("school_journeys_workspace", {
            t: tenantId,
            service_date_value: date || null,
          })
          .abortSignal(request.signal);
        if (!alive || current !== version.current) return;
        if (result.error) throw Error();
        setJourneys(readSchoolJourneys(result.data));
        setMessage("");
      } catch {
        if (alive && current === version.current) {
          setJourneys(null);
          setMessage("Daily progress could not load. Check access and refresh.");
        }
      } finally {
        clearTimeout(timeout);
        controller = null;
      }
    };
    void load();
    const timer = setInterval(() => void load(), 15000);
    const onVisible = () => void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      version.current++;
      controller?.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [client, tenantId, date, refreshTick]);
  return (
    <section aria-label="School journey progress">
      <h3>Daily journey progress</h3>
      <p>Driver-recorded events, refreshed every 15 seconds. This is not live GPS tracking.</p>
      <button type="button" className="secondary" onClick={() => setRefreshTick((t) => t + 1)}>
        Refresh daily progress
      </button>
      <label>
        Service date (blank shows today and active journeys)
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {message ? <p role="status">{message}</p> : null}
      {!journeys && !message ? <p>Loading daily progress…</p> : null}
      {journeys?.length === 0 ? <p>No journeys started for this date.</p> : null}
      {journeys?.map((j) => (
        <article className="notice" key={j.journey_id}>
          <h4>{j.details.name}</h4>
          <p>
            {j.service_date} · {j.time_zone} ·{" "}
            {j.state === "completed" ? "Finished" : "In progress"}
          </p>
          <p>
            Driver: {j.driver_label} · Vehicle: {j.vehicle_label}
          </p>
          <p>
            Started: {new Date(j.started_at).toLocaleString()}
            {j.finished_at ? ` · Finished: ${new Date(j.finished_at).toLocaleString()}` : ""}
          </p>
          <ol>
            {j.details.stops.map((stop, i) => {
              const item = schoolStopAddress(j.details, stop);
              return (
                <li key={`${stop.studentId}:${stop.kind}`}>
                  {stop.kind === "pickup" ? "Pick up" : "Drop off"} {item.student.name} ·{" "}
                  {
                    {
                      pending: "Pending",
                      picked_up: "Picked up",
                      dropped_off: "Dropped off",
                      absent: "Absent",
                    }[j.stop_states[i]!]
                  }
                </li>
              );
            })}
          </ol>
        </article>
      ))}
    </section>
  );
}
