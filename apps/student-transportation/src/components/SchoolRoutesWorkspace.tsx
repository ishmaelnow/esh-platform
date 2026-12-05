"use client";
import { useEffect, useRef, useState } from "react";
import {
  SCHOOL_WEEKDAYS,
  readSchoolRoutes,
  schoolRouteIssue,
  schoolRouteStops,
  schoolStopAddress,
  type SchoolRoute,
  type SchoolRouteDetails,
  type SchoolRouteWorkspace,
  type Json,
} from "@esh-platform/supabase";
import { StudentRouteMap } from "@esh-platform/maps/client";
import type { StudentStop, StudentRoadRoute } from "@esh-platform/maps";
import type { StaffWorkspace } from "../lib/staff";
import { readRequestStudents } from "../lib/customer";
import { ACCOMMODATIONS } from "../lib/geography";
import { AddressPicker } from "./GeographicRequest";

type Request = {
  request_id: string;
  destination_address: string;
  students: Json;
  scheduled_at: string;
};
const fresh = (): SchoolRouteDetails => ({
  name: "",
  direction: "morning",
  timeZone: "America/New_York",
  startDate: "",
  endDate: "",
  startTime: "07:00",
  endTime: "08:30",
  weekdays: [1, 2, 3, 4, 5],
  students: [],
  stops: [],
  notes: "",
});
export function SchoolRoutesWorkspace({ workspace }: { workspace: StaffWorkspace }) {
  const { client, tenantId, onBusy } = workspace;
  const [data, setData] = useState<SchoolRouteWorkspace | null>(null);
  const [requests, setRequests] = useState<Request[]>([]);
  const [route, setRoute] = useState<SchoolRoute | null>(null);
  const [details, setDetails] = useState<SchoolRouteDetails | null>(null);
  const [driver, setDriver] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [state, setState] = useState<SchoolRoute["state"]>("draft");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<{ stops: StudentStop[]; route: StudentRoadRoute } | null>(
    null,
  );
  const generation = useRef(0),
    mutation = useRef(false);
  const newId = useRef("");
  const retry = useRef<{ signature: string; key: string } | null>(null);
  async function load() {
    const current = ++generation.current;
    const result = await client.rpc("school_route_workspace", { t: tenantId });
    if (current !== generation.current) return;
    if (result.error) {
      setData(null);
      if (result.status === 401 || result.status === 403) {
        setDetails(null);
        setPreview(null);
      }
      throw Error("School routes could not load. Check staff access and retry.");
    }
    const next = result.data as unknown as SchoolRouteWorkspace;
    const routes = readSchoolRoutes(next?.routes);
    if (!Array.isArray(next.drivers) || !Array.isArray(next.vehicles))
      throw Error("Route resources unavailable.");
    setData({ ...next, routes });
    const source = await client
      .from("student_transportation_requests")
      .select("request_id,destination_address,students,scheduled_at")
      .eq("tenant_id", tenantId)
      .eq("status", "submitted")
      .order("created_at", { ascending: false })
      .limit(100);
    if (current !== generation.current) return;
    if (source.error) {
      setRequests([]);
    } else {
      setRequests(source.data ?? []);
    }
  }
  useEffect(() => {
    void load().catch((e: Error) => setMessage(e.message));
    return () => {
      generation.current++;
    };
    // The staff shell keys this workspace by account and tenant.
  }, [client, tenantId]);
  const run = async (action: () => Promise<void>) => {
    if (mutation.current) return;
    mutation.current = true;
    setBusy(true);
    onBusy(true);
    setMessage("");
    try {
      await action();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Change could not be confirmed. Refresh before retrying.",
      );
    } finally {
      mutation.current = false;
      setBusy(false);
      onBusy(false);
    }
  };
  function edit(value: SchoolRoute | null, copy = false) {
    setRoute(copy ? null : value);
    newId.current = crypto.randomUUID();
    retry.current = null;
    setDetails(
      value
        ? structuredClone({
            ...value.details,
            ...(copy
              ? { name: `${value.details.name} — return`, direction: "return" as const }
              : {}),
          })
        : fresh(),
    );
    setDriver(copy ? "" : (value?.driver_profile_id ?? ""));
    setVehicle(copy ? "" : (value?.vehicle_id ?? ""));
    setState(copy ? "draft" : (value?.state ?? "draft"));
    setMessage("");
    setPreview(null);
  }
  const update = (patch: Partial<SchoolRouteDetails>) => {
    setDetails((d) => (d ? { ...d, ...patch } : d));
    setPreview(null);
  };
  const issue = details ? schoolRouteIssue(details) : null;
  const missingResource = state === "assigned" && (!driver || !vehicle);
  async function save() {
    if (!details || issue || missingResource) return;
    await run(async () => {
      const args = {
        t: tenantId,
        r: route?.route_id ?? newId.current,
        expected_revision: route?.revision ?? 0,
        data_value: details as unknown as Json,
        state_value: state,
        driver_value: state === "assigned" ? driver : null,
        vehicle_value: state === "assigned" ? vehicle : null,
      };
      const signature = JSON.stringify(args);
      if (retry.current?.signature !== signature)
        retry.current = { signature, key: crypto.randomUUID() };
      const result = await client.rpc("save_school_route", {
        ...args,
        request_value: retry.current.key,
      });
      if (result.error) {
        const known =
          /Route changed|Driver must opt in|Select an active|Select both|Retry details changed/.exec(
            result.error.message,
          )?.[0];
        throw Error(
          known
            ? `${known}. Refresh routes if another staff member edited this assignment.`
            : "Route could not be saved. Your entries are retained; retry or refresh routes.",
        );
      }
      // Commit the returned revision before refreshing; retrying a failed refresh must not duplicate a save.
      setRoute({
        route_id: args.r,
        tenant_id: tenantId,
        revision: result.data,
        state,
        driver_profile_id: args.driver_value,
        vehicle_id: args.vehicle_value,
        details,
      });
      retry.current = null;
      await load();
      setMessage("Route saved. Driver and vehicle change only when staff edits this assignment.");
    });
  }
  return (
    <section className="school-routes-workspace">
      <h2>School routes</h2>
      <p>
        Receive students, arrange stops and assign your Driver and vehicle. No district policy setup
        required.
      </p>
      <p className="notice">
        Assignment preparation. Daily trip execution and school tracking are not available yet.
      </p>
      <div className="portal-actions">
        <button disabled={busy || !data} onClick={() => edit(null)}>
          New school route
        </button>
        <button className="secondary" disabled={busy} onClick={() => void run(load)}>
          Refresh routes
        </button>
      </div>
      {details ? (
        <form
          key={newId.current}
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
          className="school-route-editor"
        >
          <fieldset disabled={busy}>
            <legend>{route ? "Edit school route" : "New school route"}</legend>
            {!route && requests.length ? (
              <label>
                Start with an existing request (optional)
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const source = requests.find((r) => r.request_id === e.target.value);
                    if (!source) return;
                    const students = readRequestStudents(source.students).map((s) => ({
                      id: crypto.randomUUID(),
                      name: s.name,
                      home: s.pickupAddress,
                      school: source.destination_address,
                      requirements: (s.accommodations ?? [])
                        .map((a) => ACCOMMODATIONS[a])
                        .join(", "),
                    }));
                    update({ students, stops: schoolRouteStops(students) });
                  }}
                >
                  <option value="">Enter students directly</option>
                  {requests.map((r) => (
                    <option value={r.request_id} key={r.request_id}>
                      {r.destination_address} · {new Date(r.scheduled_at).toLocaleDateString()}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label>
              Route name
              <input
                required
                maxLength={160}
                value={details.name}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              Journey
              <select
                aria-label="Journey"
                value={details.direction}
                onChange={(e) =>
                  update({ direction: e.target.value as SchoolRouteDetails["direction"] })
                }
              >
                <option value="morning">Homes to schools</option>
                <option value="return">Schools to homes</option>
              </select>
            </label>
            <div className="school-route-grid">
              <label>
                First service date
                <input
                  type="date"
                  required
                  value={details.startDate}
                  onChange={(e) => update({ startDate: e.target.value })}
                />
              </label>
              <label>
                Last service date
                <input
                  type="date"
                  required
                  value={details.endDate}
                  onChange={(e) => update({ endDate: e.target.value })}
                />
              </label>
              <label>
                Start time
                <input
                  type="time"
                  required
                  value={details.startTime}
                  onChange={(e) => update({ startTime: e.target.value })}
                />
              </label>
              <label>
                Finish by
                <input
                  type="time"
                  required
                  value={details.endTime}
                  onChange={(e) => update({ endTime: e.target.value })}
                />
              </label>
            </div>
            <label>
              Local time zone
              <input
                required
                value={details.timeZone}
                onChange={(e) => update({ timeZone: e.target.value })}
                list="school-route-zones"
              />
            </label>
            <datalist id="school-route-zones">
              {["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles"].map(
                (z) => (
                  <option key={z} value={z} />
                ),
              )}
            </datalist>
            <fieldset>
              <legend>Service days</legend>
              <div className="school-route-days">
                {SCHOOL_WEEKDAYS.map((day, i) => (
                  <label key={day}>
                    <input
                      type="checkbox"
                      checked={details.weekdays.includes(i + 1)}
                      onChange={(e) =>
                        update({
                          weekdays: e.target.checked
                            ? [...details.weekdays, i + 1].sort()
                            : details.weekdays.filter((d) => d !== i + 1),
                        })
                      }
                    />
                    {day}
                  </label>
                ))}
              </div>
            </fieldset>
            <h3>Students</h3>
            {details.students.map((s, index) => (
              <div className="notice" key={s.id}>
                <h4>Student {index + 1}</h4>
                {([["name", "Student name", 120]] as const).map(([key, label, max]) => (
                  <label key={key}>
                    {label}
                    <input
                      required
                      maxLength={max}
                      value={s[key]}
                      onChange={(e) =>
                        update({
                          students: details.students.map((v) =>
                            v.id === s.id ? { ...v, [key]: e.target.value } : v,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
                {(
                  [
                    ["home", "Home pickup address"],
                    ["school", "School address"],
                  ] as const
                ).map(([key, label]) => (
                  <AddressPicker
                    key={`${s.id}:${key}`}
                    label={label}
                    client={client}
                    tenantId={tenantId}
                    automatic
                    initialText={s[key]}
                    value={null}
                    onTextChange={(text) =>
                      update({
                        students: details.students.map((v) =>
                          v.id === s.id ? { ...v, [key]: text } : v,
                        ),
                      })
                    }
                    onChange={(choice) => {
                      if (choice)
                        update({
                          students: details.students.map((v) =>
                            v.id === s.id ? { ...v, [key]: choice.address } : v,
                          ),
                        });
                    }}
                  />
                ))}
                <label>
                  Transportation needs or instructions (optional)
                  <input
                    maxLength={1000}
                    value={s.requirements}
                    onChange={(e) =>
                      update({
                        students: details.students.map((v) =>
                          v.id === s.id ? { ...v, requirements: e.target.value } : v,
                        ),
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    update({
                      students: details.students.filter((v) => v.id !== s.id),
                      stops: details.stops.filter((v) => v.studentId !== s.id),
                    })
                  }
                >
                  Remove student {index + 1}
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const student = {
                  id: crypto.randomUUID(),
                  name: "",
                  home: "",
                  school: "",
                  requirements: "",
                };
                const stops = [...details.stops],
                  firstDrop = stops.findIndex((s) => s.kind === "dropoff");
                stops.splice(firstDrop < 0 ? stops.length : firstDrop, 0, {
                  studentId: student.id,
                  kind: "pickup",
                });
                stops.push({ studentId: student.id, kind: "dropoff" });
                update({ students: [...details.students, student], stops });
              }}
            >
              Add student
            </button>
            {details.stops.length ? (
              <details>
                <summary>Stop order · {details.stops.length} stops</summary>
                <p>Arrange the journey here. Each student's pickup must precede their drop-off.</p>
                <ol>
                  {details.stops.map((s, i) => {
                    const item = schoolStopAddress(details, s);
                    return (
                      <li key={`${s.studentId}:${s.kind}`}>
                        <strong>
                          {s.kind === "pickup" ? "Pick up" : "Drop off"}{" "}
                          {item.student.name || "Student"}
                        </strong>
                        <p>{item.address || "Enter address above"}</p>
                        <div className="portal-actions">
                          {([-1, 1] as const).map((offset) => (
                            <button
                              type="button"
                              className="secondary"
                              key={offset}
                              disabled={i + offset < 0 || i + offset >= details.stops.length}
                              onClick={() => {
                                const stops = [...details.stops];
                                [stops[i], stops[i + offset]] = [stops[i + offset]!, stops[i]!];
                                update({ stops });
                              }}
                            >
                              {offset < 0 ? "Move earlier" : "Move later"}
                            </button>
                          ))}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </details>
            ) : null}
            <h3>Assignment</h3>
            <label>
              Assignment status
              <select
                aria-label="Assignment status"
                value={state}
                onChange={(e) => setState(e.target.value as SchoolRoute["state"])}
              >
                <option value="draft">Draft — assign later</option>
                <option value="assigned">Assign to Driver and vehicle</option>
                {route ? (
                  <option value="archived">Archive — remove from Driver's assignments</option>
                ) : null}
              </select>
            </label>
            {state === "assigned" ? (
              <>
                <label>
                  Driver
                  <select
                    aria-label="Driver"
                    required
                    value={driver}
                    onChange={(e) => setDriver(e.target.value)}
                  >
                    <option value="">Select Driver</option>
                    {data?.drivers.map((d) => (
                      <option
                        key={d.id}
                        value={d.id}
                        disabled={!d.willing && d.id !== route?.driver_profile_id}
                      >
                        {d.name}
                        {d.willing ? "" : " — not accepting new school routes"}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Vehicle
                  <select
                    aria-label="Vehicle"
                    required
                    value={vehicle}
                    onChange={(e) => setVehicle(e.target.value)}
                  >
                    <option value="">Select vehicle</option>
                    {data?.vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  Drivers opt in under School Routes in their existing Driver app. Staff chooses
                  both resources. Confirm capacity and availability before arranging service.
                </p>
              </>
            ) : null}
            <label>
              Route instructions (optional)
              <textarea
                maxLength={2000}
                value={details.notes}
                onChange={(e) => update({ notes: e.target.value })}
              />
            </label>
          </fieldset>
          <div className="school-route-save">
            <p role="status">
              {busy
                ? "Saving…"
                : (issue ?? (missingResource ? "Select both Driver and vehicle." : message))}
            </p>
            <div className="portal-actions">
              <button disabled={busy || !!issue || missingResource}>Save route</button>
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => {
                  setDetails(null);
                  setRoute(null);
                  setPreview(null);
                  setMessage("");
                }}
              >
                Close editor
              </button>
            </div>
          </div>
        </form>
      ) : message ? (
        <p role="status">{message}</p>
      ) : null}
      {data ? (
        <div>
          <h3>Saved routes</h3>
          {!data.routes.length ? (
            <p>No school routes yet.</p>
          ) : (
            data.routes.map((r) => (
              <article className="notice" key={r.route_id}>
                <h4>{r.details.name}</h4>
                <p>
                  {r.state} · {r.details.students.length} students ·{" "}
                  {r.details.direction === "morning" ? "Homes to schools" : "Schools to homes"}
                </p>
                <p>
                  {r.details.startDate} – {r.details.endDate} · {r.details.startTime}–
                  {r.details.endTime} · {r.details.timeZone}
                </p>
                {r.state === "assigned" ? (
                  <p>
                    Driver:{" "}
                    {data.drivers.find((d) => d.id === r.driver_profile_id)?.name ??
                      "Assigned Driver (currently inactive)"}{" "}
                    · Vehicle:{" "}
                    {data.vehicles.find((v) => v.id === r.vehicle_id)?.name ??
                      "Assigned vehicle (currently inactive)"}
                  </p>
                ) : null}
                <div className="portal-actions">
                  <button disabled={busy} onClick={() => edit(r)}>
                    Edit route
                  </button>
                  <button className="secondary" disabled={busy} onClick={() => edit(r, true)}>
                    Copy for return journey
                  </button>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        setPreview(null);
                        const auth = await client.auth.getSession();
                        if (!auth.data.session) throw Error("Sign in again.");
                        const response = await fetch("/api/school-routes/preview", {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${auth.data.session.access_token}`,
                          },
                          body: JSON.stringify({ tenantId, routeId: r.route_id }),
                        });
                        if (!response.ok)
                          throw Error(
                            "Map preview unavailable. Check the saved addresses and retry.",
                          );
                        setPreview(
                          (await response.json()) as {
                            stops: StudentStop[];
                            route: StudentRoadRoute;
                          },
                        );
                        setMessage(`Map preview: ${r.details.name}`);
                      })
                    }
                  >
                    Show route map
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        <p role="status">{message || "Loading school routes…"}</p>
      )}
      {preview && process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ? (
        <StudentRouteMap
          stops={preview.stops}
          route={preview.route}
          accessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
          caption="Proposed journey in your saved stop order. Map coordinates are navigation suggestions, not a physical stop inspection."
        />
      ) : null}
    </section>
  );
}
