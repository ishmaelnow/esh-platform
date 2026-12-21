"use client";
import { useEffect, useRef, useState } from "react";
import { DriverSchoolRouteMap } from "./DriverSchoolRouteMap";
import { DriverSchoolJourneys } from "./DriverSchoolJourneys";
import {
  readSchoolRoutes,
  schoolStopAddress,
  SCHOOL_WEEKDAYS,
  type PlatformSupabaseClient,
  type SchoolRoute,
} from "@esh-platform/supabase";

export function DriverSchoolRoutes({ client }: { client: PlatformSupabaseClient }) {
  const [routes, setRoutes] = useState<SchoolRoute[] | null>(null);
  const [willing, setWilling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const mounted = useRef(false),
    sequence = useRef(0),
    mutation = useRef(false);
  async function load() {
    const current = ++sequence.current;
    const result = await client.rpc("my_driver_school_routes");
    if (!mounted.current || current !== sequence.current) return;
    if (result.error) {
      setRoutes(null);
      throw Error("School routes could not load. Check your connection and refresh.");
    }
    const value = result.data as { willing?: unknown; routes?: unknown };
    if (typeof value.willing !== "boolean") throw Error("School assignments unavailable.");
    setRoutes(readSchoolRoutes(value.routes));
    setWilling(value.willing);
  }
  useEffect(() => {
    mounted.current = true;
    const refresh = () => {
      if (document.visibilityState !== "visible" || mutation.current) return;
      void load().catch((e: Error) => {
        if (mounted.current) {
          setRoutes(null);
          setMessage(e.message);
        }
      });
    };
    refresh();
    const interval = window.setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      mounted.current = false;
      sequence.current++;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
    // Component is keyed to the authenticated Driver in page.tsx.
  }, [client]);
  async function change() {
    if (mutation.current || !routes) return;
    mutation.current = true;
    sequence.current++;
    setBusy(true);
    setMessage("");
    try {
      const result = await client.rpc("set_my_school_route_willingness", {
        enabled_value: !willing,
      });
      if (!mounted.current) return;
      if (result.error) throw Error("Preference could not be confirmed. Refresh before retrying.");
      setWilling(result.data);
      await load();
      if (mounted.current)
        setMessage(
          "Preference saved. Existing route assignments stay in place until staff changes them.",
        );
    } catch (e) {
      if (mounted.current)
        setMessage(e instanceof Error ? e.message : "Preference could not be saved.");
    } finally {
      mutation.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return (
    <div className="driver-school-routes">
      <p>Your company's school assignments are separate from ride offers.</p>
      <label className="preorder-setting">
        Accept new school route assignments
        <input
          type="checkbox"
          role="switch"
          checked={willing}
          disabled={busy || routes === null}
          onChange={() => void change()}
        />
      </label>
      <p>
        Turning this off does not remove existing assignments. Contact your company for changes.
      </p>
      <button
        type="button"
        className="secondary"
        disabled={busy}
        onClick={() => {
          setMessage("");
          void load().catch((e: Error) => {
            if (mounted.current) {
              setRoutes(null);
              setMessage(e.message);
            }
          });
        }}
      >
        Refresh school routes
      </button>
      {message ? <p role="status">{message}</p> : null}
      <p className="upload-message">
        Daily school journeys are separate from ordinary ride offers. Live school tracking is not
        available yet.
      </p>
      {routes ? <DriverSchoolJourneys client={client} routes={routes} /> : null}
      <h2>Recurring assignments</h2>
      {routes === null ? (
        <p>{message ? "Assignments unavailable." : "Loading school routes…"}</p>
      ) : !routes.length ? (
        <p>No school routes assigned to you.</p>
      ) : (
        routes.map((r) => (
          <article className="preorder-card" key={r.route_id}>
            <h2>{r.details.name}</h2>
            <p>
              {r.details.direction === "morning" ? "Homes to schools" : "Schools to homes"} ·{" "}
              {r.details.students.length} students
            </p>
            <p>
              {r.details.startDate} – {r.details.endDate}
              <br />
              {r.details.startTime}–{r.details.endTime} · {r.details.timeZone}
            </p>
            <p>{r.details.weekdays.map((d) => SCHOOL_WEEKDAYS[d - 1]).join(", ")}</p>
            <p>Assigned vehicle: {r.vehicle_label ?? "Contact your company for vehicle details"}</p>
            {r.details.notes ? <p>{r.details.notes}</p> : null}
            <details>
              <summary>Students and stops</summary>
              <ol>
                {r.details.stops.map((stop) => {
                  const { student, address } = schoolStopAddress(r.details, stop);
                  return (
                    <li key={`${stop.studentId}:${stop.kind}`}>
                      <strong>
                        {stop.kind === "pickup" ? "Pick up" : "Drop off"} {student.name}
                      </strong>
                      <p>{address}</p>
                      {student.requirements ? <p>{student.requirements}</p> : null}
                    </li>
                  );
                })}
              </ol>
            </details>
            <p>Assigned by your company. Staff must explicitly change the Driver or vehicle.</p>
            <DriverSchoolRouteMap client={client} route={r} />
          </article>
        ))
      )}
    </div>
  );
}
