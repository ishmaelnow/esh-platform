"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  readSchoolJourneys,
  schoolJourneyCorrectionError,
  schoolJourneyCorrectionIsDefinitive,
  schoolStopAddress,
  schoolStudentJourneyState,
  type PlatformSupabaseClient,
  type SchoolJourney,
  type SchoolJourneyCorrection,
} from "@esh-platform/supabase";

type CorrectionState = "pending" | "picked_up" | "dropped_off" | "absent";
type CorrectionReason = SchoolJourneyCorrection["reasonCode"];
type CorrectionDraft = {
  journeyId: string;
  expectedRevision: number;
  pickupIndex: number;
  state: CorrectionState;
  reasonCode: CorrectionReason | "";
  locked: boolean;
};
const stateLabels: Record<CorrectionState, string> = {
  pending: "Not yet picked up",
  picked_up: "Picked up; not dropped off",
  dropped_off: "Dropped off",
  absent: "Absent",
};
const reasonLabels: Record<CorrectionReason, string> = {
  driver_reported_error: "Driver reported a recording error",
  school_staff_verified_error: "School staff verified a recording error",
  late_status_entry: "Late status entry",
};
const statusLabel = (state: CorrectionState) =>
  ({ pending: "Pending", picked_up: "Picked up", dropped_off: "Dropped off", absent: "Absent" })[
    state
  ];

export function SchoolJourneyProgress({
  client,
  tenantId,
}: {
  client: PlatformSupabaseClient;
  tenantId: string;
}) {
  const [journeys, setJourneys] = useState<SchoolJourney[] | null>(null),
    [date, setDate] = useState(""),
    [message, setMessage] = useState(""),
    [correctionMessage, setCorrectionMessage] = useState(""),
    [correctionBusy, setCorrectionBusy] = useState(false),
    [draft, setDraft] = useState<CorrectionDraft | null>(null);
  const version = useRef(0);
  const correctionRetry = useRef<{ signature: string; key: string } | null>(null);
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

  useEffect(() => {
    setDraft(null);
    setCorrectionMessage("");
    correctionRetry.current = null;
  }, [tenantId, date]);

  function beginCorrection(journey: SchoolJourney, pickupIndex: number) {
    const current = schoolStudentJourneyState(journey, pickupIndex);
    if (!current) return;
    setCorrectionMessage("");
    correctionRetry.current = null;
    setDraft({
      journeyId: journey.journey_id,
      expectedRevision: journey.revision,
      pickupIndex,
      state: current,
      reasonCode: "",
      locked: false,
    });
  }

  async function submitCorrection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const journey = journeys?.find((item) => item.journey_id === draft.journeyId);
    if (!journey) return;
    const signature = JSON.stringify([
      draft.journeyId,
      draft.expectedRevision,
      draft.pickupIndex,
      draft.state,
      draft.reasonCode,
    ]);
    if (correctionRetry.current && correctionRetry.current.signature !== signature) {
      setCorrectionMessage("Refresh progress before changing an uncertain correction.");
      return;
    }
    const requestKey = correctionRetry.current?.key ?? crypto.randomUUID();
    correctionRetry.current = { signature, key: requestKey };
    setCorrectionBusy(true);
    setCorrectionMessage("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const result = await client
        .rpc("correct_school_journey_staff", {
          journey_value: draft.journeyId,
          expected_revision: draft.expectedRevision,
          stop_value: draft.pickupIndex,
          state_value: draft.state,
          reason_value: draft.reasonCode,
          request_value: requestKey,
        })
        .abortSignal(controller.signal);
      if (result.error) {
        const definitive = schoolJourneyCorrectionIsDefinitive(result.error);
        if (definitive) correctionRetry.current = null;
        const feedback = schoolJourneyCorrectionError(result.error);
        if (feedback === "Journey changed. Refresh before retrying") {
          setDraft(null);
          setRefreshTick((tick) => tick + 1);
          setCorrectionMessage("Journey changed. Progress refreshed; review the current status and try again.");
        } else {
          setDraft((current) => (current ? { ...current, locked: !definitive } : current));
          setCorrectionMessage(feedback);
        }
        if (feedback === "School route staff access required") setJourneys(null);
        return;
      }
      correctionRetry.current = null;
      setDraft(null);
      setCorrectionMessage("Correction saved. Daily progress refreshed.");
      setRefreshTick((tick) => tick + 1);
    } catch {
      setDraft((current) => (current ? { ...current, locked: true } : current));
      setCorrectionMessage(
        "Correction result is uncertain. Retry the same correction or refresh progress before making another.",
      );
    } finally {
      clearTimeout(timeout);
      setCorrectionBusy(false);
    }
  }

  function refreshAndDiscardCorrection() {
    correctionRetry.current = null;
    setDraft(null);
    setCorrectionMessage("");
    setRefreshTick((tick) => tick + 1);
  }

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
      {correctionMessage ? <p role="status">{correctionMessage}</p> : null}
      {!journeys && !message ? <p>Loading daily progress…</p> : null}
      {journeys?.length === 0 ? <p>No journeys started for this date.</p> : null}
      {journeys?.map((j) => (
        <article className="notice" key={j.journey_id}>
          <h4>{j.details.name}</h4>
          <p>
            {j.service_date} · {j.time_zone} · {j.state === "completed" ? "Finished" : "In progress"}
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
              const studentState = stop.kind === "pickup" ? schoolStudentJourneyState(j, i) : null;
              return (
                <li key={`${stop.studentId}:${stop.kind}`}>
                  {stop.kind === "pickup" ? "Pick up" : "Drop off"} {item.student.name} ·{" "}
                  {stop.kind === "pickup" && studentState
                    ? statusLabel(studentState)
                    : {
                        pending: "Pending",
                        picked_up: "Picked up",
                        dropped_off: "Dropped off",
                        absent: "Absent",
                      }[j.stop_states[i]!]}
                  {stop.kind === "pickup" && studentState ? (
                    draft?.journeyId === j.journey_id && draft.pickupIndex === i ? (
                      <form onSubmit={(event) => void submitCorrection(event)}>
                        <p>
                          This corrects both of this student’s stop states and creates an auditable
                          correction. Finished journeys cannot be reset to pending.
                        </p>
                        <label>
                          Corrected student status
                          <select
                            value={draft.state}
                            disabled={draft.locked || correctionBusy}
                            onChange={(e) =>
                              setDraft({ ...draft, state: e.target.value as CorrectionState })
                            }
                          >
                            {(
                              j.state === "completed"
                                ? (["dropped_off", "absent"] as const)
                                : (["pending", "picked_up", "dropped_off", "absent"] as const)
                            ).map((state) => (
                              <option key={state} value={state}>
                                {stateLabels[state]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Correction reason
                          <select
                            value={draft.reasonCode}
                            disabled={draft.locked || correctionBusy}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                reasonCode: e.target.value as CorrectionReason | "",
                              })
                            }
                          >
                            <option value="">Choose a reason</option>
                            {Object.entries(reasonLabels).map(([code, label]) => (
                              <option key={code} value={code}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="portal-actions">
                          <button
                            disabled={
                              correctionBusy ||
                              draft.state === studentState ||
                              !draft.reasonCode
                            }
                          >
                            {draft.locked ? "Retry same correction" : "Save correction"}
                          </button>
                          <button
                            type="button"
                            className="secondary"
                            disabled={correctionBusy || draft.locked}
                            onClick={() => {
                              correctionRetry.current = null;
                              setDraft(null);
                              setCorrectionMessage("");
                            }}
                          >
                            Cancel
                          </button>
                          {draft.locked ? (
                            <button
                              type="button"
                              className="secondary"
                              disabled={correctionBusy}
                              onClick={refreshAndDiscardCorrection}
                            >
                              Refresh and discard uncertain correction
                            </button>
                          ) : null}
                        </div>
                      </form>
                    ) : (
                      <div className="portal-actions">
                        <button
                          type="button"
                          className="secondary"
                          disabled={!!draft || correctionBusy}
                          onClick={() => beginCorrection(j, i)}
                        >
                          Correct student status
                        </button>
                      </div>
                    )
                  ) : null}
                </li>
              );
            })}
          </ol>
          {j.corrections.length ? (
            <div aria-label="Journey correction history">
              <h5>Staff corrections</h5>
              <ul>
                {j.corrections.map((correction) => {
                  const stop = j.details.stops[correction.pickupStopIndex]!;
                  const student = schoolStopAddress(j.details, stop).student;
                  return (
                    <li key={`${j.journey_id}:${correction.revision}`}>
                      {new Date(correction.createdAt).toLocaleString()} · {student.name}: corrected to{" "}
                      {statusLabel(correction.state)} · {reasonLabels[correction.reasonCode]}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </article>
      ))}
    </section>
  );
}
