import { describe, expect, it } from "vitest";
import {
  canRecordSchoolStop,
  readSchoolJourneys,
  readSchoolJourneyDay,
  schoolJourneyCorrectionError,
  schoolJourneyCorrectionIsDefinitive,
  schoolStudentJourneyState,
  type SchoolJourney,
} from "./school-journeys";
const fixture = (): SchoolJourney => ({
  journey_id: "TEST JOURNEY",
  tenant_id: "TEST TENANT",
  route_id: "TEST ROUTE",
  route_revision: 1,
  driver_profile_id: "TEST DRIVER",
  vehicle_id: "TEST VEHICLE",
  driver_label: "TEST DRIVER",
  vehicle_label: "TEST VAN",
  service_date: "2026-12-13",
  time_zone: "America/New_York",
  state: "in_progress",
  revision: 1,
  started_at: "2026-12-13T12:00:00Z",
  finished_at: null,
  details: {
    name: "TEST DAILY",
    notes: "",
    direction: "morning",
    timeZone: "America/New_York",
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    startTime: "07:00",
    endTime: "09:00",
    weekdays: [1, 2, 3, 4, 5],
    students: [
      { id: "a", name: "TEST A", home: "TEST HOME A", school: "TEST SCHOOL A", requirements: "" },
      { id: "b", name: "TEST B", home: "TEST HOME B", school: "TEST SCHOOL B", requirements: "" },
    ],
    stops: [
      { studentId: "a", kind: "pickup" },
      { studentId: "b", kind: "pickup" },
      { studentId: "a", kind: "dropoff" },
      { studentId: "b", kind: "dropoff" },
    ],
  },
  stop_states: ["pending", "pending", "pending", "pending"],
  corrections: [],
});
describe("daily school journey projections", () => {
  it("accepts matching snapshots and validates day availability", () => {
    const j = fixture();
    expect(readSchoolJourneys([j])).toEqual([j]);
    expect(
      readSchoolJourneyDay({
        journeys: [j],
        startable: [{ route_id: "TEST ROUTE", route_revision: 1, service_date: "2026-12-13" }],
      }).journeys,
    ).toHaveLength(1);
    expect(() =>
      readSchoolJourneyDay({
        journeys: [],
        startable: [{ route_id: "x", route_revision: -1, service_date: "2026-12-13" }],
      }),
    ).toThrow();
  });
  it("requires pickup before drop-off controls, with absent students resolved", () => {
    const j = fixture();
    expect(canRecordSchoolStop(j, 0)).toBe(true);
    expect(canRecordSchoolStop(j, 2)).toBe(false);
    j.stop_states = ["picked_up", "absent", "pending", "absent"];
    expect(readSchoolJourneys([j])).toHaveLength(1);
    expect(canRecordSchoolStop(j, 2)).toBe(true);
    expect(canRecordSchoolStop(j, 1)).toBe(false);
  });
  it.each([
    null,
    {},
    [{ ...fixture(), stop_states: [] }],
    [{ ...fixture(), stop_states: ["pending", "pending", "dropped_off", "pending"] }],
    [{ ...fixture(), stop_states: ["absent", "pending", "pending", "pending"] }],
    [{ ...fixture(), revision: 0 }],
    [{ ...fixture(), service_date: "2026-02-30" }],
    [{ ...fixture(), state: "completed", finished_at: "2026-12-13T13:00:00Z" }],
  ])("rejects malformed/inconsistent daily results %j", (value) =>
    expect(() => readSchoolJourneys(value)).toThrow(),
  );
  it("retains finished history and disables further actions", () => {
    const j = fixture();
    j.stop_states = ["picked_up", "absent", "dropped_off", "absent"];
    j.state = "completed";
    j.finished_at = "2026-12-13T13:00:00Z";
    expect(readSchoolJourneys([j])).toHaveLength(1);
    expect(canRecordSchoolStop(j, 2)).toBe(false);
    j.finished_at = "2026-12-13T11:00:00Z";
    expect(() => readSchoolJourneys([j])).toThrow();
  });
  it("validates immutable staff correction history and projects the combined student state", () => {
    const j = fixture();
    expect(schoolStudentJourneyState(j, 0)).toBe("pending");
    j.stop_states = ["picked_up", "pending", "pending", "pending"];
    expect(schoolStudentJourneyState(j, 0)).toBe("picked_up");
    j.stop_states = ["picked_up", "pending", "dropped_off", "pending"];
    expect(schoolStudentJourneyState(j, 0)).toBe("dropped_off");
    j.corrections = [
      {
        revision: 2,
        pickupStopIndex: 0,
        state: "picked_up",
        reasonCode: "driver_reported_error",
        createdAt: "2026-12-13T12:30:00Z",
      },
    ];
    j.revision = 2;
    expect(readSchoolJourneys([j])[0]?.corrections).toEqual(j.corrections);
    expect(() =>
      readSchoolJourneys([{ ...j, corrections: [{ ...j.corrections[0], pickupStopIndex: 2 }] }]),
    ).toThrow();
    expect(() =>
      readSchoolJourneys([{ ...j, corrections: [{ ...j.corrections[0], reasonCode: "free_text" }] }]),
    ).toThrow();
    expect(() =>
      readSchoolJourneys([{ ...j, corrections: [{ ...j.corrections[0], revision: 3 }] }]),
    ).toThrow();
  });
  it("distinguishes definitive correction denials from uncertain writes", () => {
    const stale = { message: "Journey changed. Refresh before retrying" };
    expect(schoolJourneyCorrectionIsDefinitive(stale)).toBe(true);
    expect(schoolJourneyCorrectionError(stale)).toBe(stale.message);
    expect(schoolJourneyCorrectionIsDefinitive({ message: "NetworkError" })).toBe(false);
    expect(schoolJourneyCorrectionError({ message: "NetworkError" })).toContain("result is uncertain");
  });
});
