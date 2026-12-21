"use client";
import { useEffect, useRef, useState } from "react";
import {
  canRecordSchoolStop,
  readSchoolJourneyDay,
  schoolJourneyError,
  schoolStopAddress,
  type PlatformSupabaseClient,
  type SchoolJourney,
  type SchoolJourneyDay,
  type SchoolRoute,
} from "@esh-platform/supabase";
import { DriverSchoolRouteMap } from "./DriverSchoolRouteMap";
export function DriverSchoolJourneys({
  client,
  routes,
}: {
  client: PlatformSupabaseClient;
  routes: SchoolRoute[];
}) {
  const [day, setDay] = useState<SchoolJourneyDay | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const generation = useRef(0),
    writing = useRef(false),
    alive = useRef(false);
  const readController = useRef<AbortController | null>(null);
  const retry = useRef<{ signature: string; key: string } | null>(null);
  async function load() {
    const version = ++generation.current;
    readController.current?.abort();
    const controller = new AbortController();
    readController.current = controller;
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const result = await client.rpc("my_school_journeys").abortSignal(controller.signal);
      if (!alive.current || version !== generation.current) return false;
      if (result.error) throw Error();
      setDay(readSchoolJourneyDay(result.data));
      setMessage("");
      return true;
    } catch {
      if (alive.current && version === generation.current) {
        setDay(null);
        setMessage("Daily journeys could not load. Refresh to retry.");
      }
      return false;
    } finally {
      clearTimeout(timeout);
      if (version === generation.current) readController.current = null;
    }
  }
  useEffect(() => {
    alive.current = true;
    const refresh = () => {
      if (document.visibilityState !== "visible" || writing.current || readController.current)
        return;
      void load();
    };
    refresh();
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive.current = false;
      generation.current++;
      readController.current?.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [client]);
  async function perform(signature: string, action: (key: string) => Promise<void>) {
    if (writing.current) return;
    writing.current = true;
    generation.current++;
    readController.current?.abort();
    setBusy(true);
    setMessage("");
    if (retry.current?.signature !== signature)
      retry.current = { signature, key: crypto.randomUUID() };
    try {
      await action(retry.current.key);
      retry.current = null;
      if (alive.current) {
        if (await load()) setMessage("Daily journey progress saved.");
      }
    } catch (error) {
      if (alive.current) {
        setDay(null);
        setMessage(schoolJourneyError(error));
      }
    } finally {
      writing.current = false;
      if (alive.current) setBusy(false);
    }
  }
  function start(route: SchoolRoute, date: string) {
    const args = { route_value: route.route_id, expected_revision: route.revision };
    void perform(JSON.stringify({ ...args, date }), async (key) => {
      const result = await client
        .rpc("start_my_school_journey", { ...args, request_value: key })
        .abortSignal(AbortSignal.timeout(15000));
      if (result.error) throw result.error;
    });
  }
  function record(j: SchoolJourney, action: string, index: number | null) {
    const args = {
      journey_value: j.journey_id,
      expected_revision: j.revision,
      action_value: action,
      stop_value: index,
    };
    void perform(JSON.stringify(args), async (key) => {
      const result = await client
        .rpc("update_my_school_journey", { ...args, request_value: key })
        .abortSignal(AbortSignal.timeout(15000));
      if (result.error) throw result.error;
    });
  }
  const active = day?.journeys.some((j) => j.state === "in_progress");
  return (
    <section aria-label="Daily school journeys">
      <h2>Daily journeys</h2>
      <p>
        Start on a scheduled service day in the route's local time zone. Record actual pickups,
        drop-offs or absences. Your recurring assignment stays in place.
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setMessage("");
          void load();
        }}
      >
        Refresh daily journeys
      </button>
      {message ? <p role="status">{message}</p> : null}
      {!day ? (
        <p>Daily journeys unavailable.</p>
      ) : (
        <>
          {!day.journeys.length && !day.startable.length ? (
            <p>No school journeys scheduled for today.</p>
          ) : null}
          {day.startable.map((s) => {
            const r = routes.find(
              (r) => r.route_id === s.route_id && r.revision === s.route_revision,
            );
            return r ? (
              <article className="preorder-card" key={s.route_id}>
                <h3>{r.details.name}</h3>
                <p>
                  {s.service_date} · {r.details.timeZone}
                </p>
                <button
                  type="button"
                  disabled={busy || !!active}
                  onClick={() => start(r, s.service_date)}
                >
                  Start route
                </button>
                {active ? <p>Finish your active school journey first.</p> : null}
              </article>
            ) : null;
          })}
          {day.journeys.map((j) => (
            <article className="preorder-card" key={j.journey_id}>
              <h3>{j.details.name}</h3>
              <p>
                {j.service_date} · {j.time_zone} ·{" "}
                {j.state === "completed" ? "Finished" : "In progress"}
              </p>
              <p>Assigned vehicle: {j.vehicle_label}</p>
              {j.details.notes ? <p>{j.details.notes}</p> : null}
              <p>
                Started: {new Date(j.started_at).toLocaleString()}
                {j.finished_at ? ` · Finished: ${new Date(j.finished_at).toLocaleString()}` : ""}
              </p>
              <ol>
                {j.details.stops.map((stop, i) => {
                  const { student, address } = schoolStopAddress(j.details, stop);
                  const available = canRecordSchoolStop(j, i);
                  return (
                    <li key={`${stop.studentId}:${stop.kind}`}>
                      <strong>
                        {stop.kind === "pickup" ? "Pick up" : "Drop off"} {student.name}
                      </strong>
                      <p>{address}</p>
                      {student.requirements ? <p>{student.requirements}</p> : null}
                      <p>
                        Status:{" "}
                        {
                          {
                            pending: "Pending",
                            picked_up: "Picked up",
                            dropped_off: "Dropped off",
                            absent: "Absent",
                          }[j.stop_states[i]!]
                        }
                      </p>
                      {j.state === "in_progress" ? (
                        <div className="row-actions">
                          <button
                            type="button"
                            disabled={busy || !available}
                            onClick={() => record(j, stop.kind, i)}
                          >
                            {stop.kind === "pickup" ? "Picked up" : "Dropped off"}
                          </button>
                          {stop.kind === "pickup" ? (
                            <button
                              type="button"
                              disabled={busy || !available}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Mark ${student.name} absent for this journey? Their drop-off will also be marked absent.`,
                                  )
                                )
                                  record(j, "absent", i);
                              }}
                            >
                              Absent
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
              {j.state === "in_progress" ? (
                <>
                  <button
                    type="button"
                    disabled={busy || j.stop_states.includes("pending")}
                    onClick={() => record(j, "finish", null)}
                  >
                    Finish route
                  </button>
                  {j.stop_states.includes("pending") ? (
                    <p>Resolve every student before finishing.</p>
                  ) : null}
                </>
              ) : null}
              <DriverSchoolRouteMap
                client={client}
                journeyId={j.journey_id}
                route={{
                  route_id: j.route_id,
                  tenant_id: j.tenant_id,
                  revision: j.route_revision,
                  state: "assigned",
                  driver_profile_id: j.driver_profile_id,
                  vehicle_id: j.vehicle_id,
                  details: j.details,
                }}
              />
            </article>
          ))}
        </>
      )}
    </section>
  );
}
