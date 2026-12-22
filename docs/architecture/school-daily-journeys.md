# Daily school journeys

Owner authorized continuing this increment on 2026-12-18. It extends
[company-managed school assignments](school-route-assignments.md) in the existing Driver app and
School staff portal. Release and verification status live in `../session-handoff.md`.

## Daily lifecycle

An assigned Driver explicitly starts a route on a scheduled service date. The database derives
the date from its clock and the route's saved IANA time zone, checks the term and ISO weekday,
and requires the expected assignment revision. There is no automatic daily generation or
client-selected date. The saved start/end times remain schedule information, not a newly invented
early/late-start cutoff. Morning and return templates produce separate journeys.

Starting freezes the route revision, students, ordered stops, instructions, time zone, Driver,
vehicle, and display labels. A foreign key binds the exact immutable recurring revision.
Changing, archiving or reassigning the recurring route cannot rewrite an already started journey.
The original active, verified Driver retains responsibility for that snapshot through completion;
the replacement Driver cannot start a second occurrence for the same route/date. Recurring changes
apply to journeys that have not started. Turning off willingness for new assignments does not
prevent execution of existing assignments or release them.

Each pickup is initially pending. Driver explicitly records Picked up, or confirms Absent. Absence
resolves that student's pickup and drop-off together. A drop-off requires that student's recorded
pickup. Drivers may record actual stops out of the planned order, but cannot record a drop-off
before its pickup. Finish route is denied until no stop remains pending. Completion is explicit
even when all students are absent. No automatic finish at midnight or loss of connectivity.

One route/date occurrence and one active journey per Driver and per vehicle are database-enforced.
Driver advisory locks serialize actions; the existing tenant route lock serializes starts with
template saves and other starts. Unique indexes back the occurrence and active-resource guards.
The active-vehicle check concerns school journeys only; it is not a cross-service reservation system.

## Authorization, events and audit

Migration `20261213000100_school_daily_journeys.sql` adds private `school_daily_journeys` and
`school_daily_events`. Both enable RLS with no direct grants to public, anon, authenticated or
service_role. Authenticated execution is limited to four controlled RPCs:

- `start_my_school_journey`: existing verified active Driver, exact current assignment/revision,
  service calendar, active company vehicle and no active school-resource conflict.
- `update_my_school_journey`: existing verified active Driver owning the frozen journey,
  expected daily revision and valid lifecycle transition.
- `my_school_journeys`: that Driver's active journeys, including unfinished prior days, today's
  finished journeys and scheduled assignments that have no occurrence today.
- `school_journeys_workspace`: existing explicit School reviewer admission for exactly the
  selected tenant. Default returns active journeys plus today's journeys in each route's zone;
  an optional service-date filter returns that tenant's history for the selected date.

Driver identity comes from `school_route_driver`, preserving the existing active person, tenant,
linked profile and verified Auth checks. Staff uses `school_route_reviewer`; tenant ownership,
customer accounts and other Drivers do not grant access. Shared identity/operational sessions and
the legacy Student workspace locks are unchanged. No new role, broad table read or service-key path.

Every committed action appends a private event containing journey/revision, actor, request UUID,
action parameters and database time. Unchanged request retries recover the original result;
changed payload reuse and stale new actions fail. Event rows reject update/delete/truncate.
Journey snapshot fields cannot change after insertion; only state, stop states, revision and
finish time advance. Database owners remain trusted administrators; this is not external WORM storage.
Tenant audit records only route/journey IDs, revision and optional stop index, never student names,
addresses or instructions. No notifications, mail, SMS, push, payment or ordinary booking events
are produced by starting, updating, viewing or finishing a school journey.

## Staff corrections

An admitted School route reviewer can correct one student's combined pickup/drop-off status from
the daily progress view. The operation requires the current journey revision and one controlled
reason code: Driver-reported error, staff-verified error, or late status entry. It updates both
paired stop states together, appends a new immutable `school_daily_events` row, increments the
journey revision, and writes a tenant audit event without student names, addresses, or free-text
reason content. The staff projection returns the correction history for that tenant and journey.

Corrections use the same `school_route_reviewer` admission as the existing read-only workspace,
plus row locking and request-key replay checks. A stale revision fails. Retrying the same request
returns the committed result; reusing its key with changed correction details fails. For an active
journey, staff may set the combined state to pending, picked up, dropped off, or absent. A finished
journey may be corrected only to a resolved state (dropped off or absent); correction never reopens
the journey or changes its finish time. No cancellation, Driver reassignment, or emergency
replacement booking is provided. This correction record is an audited operational correction, not
proof that a physical pickup or handoff occurred.

## Client recovery and maps

Daily controls use confirmed server state. A failed/uncertain write clears actionable daily data
and asks for refresh; no automatic write retry occurs. An unchanged action keeps its in-memory
request key, and refreshed committed progress removes already-completed actions. Writes time out
after 15 seconds; timeout cannot prove the database rolled back. Reads have a ten-second bound,
discard superseded responses and clear private results on failure. Visible screens poll every
15 seconds without overlapping reads, and refresh on foreground return. Leaving the screen or
changing authenticated scope discards in-memory data. No child-data browser cache or offline queue.

Staff has read-only per-student progress and service-date selection. Active prior-day journeys
remain visible by default. Progress describes Driver-recorded actions; it is not live GPS, proof
of actual boarding or verified physical handoff. Timestamps shown by the browser use its local
display zone; the service date and route time zone are shown separately.

Driver daily maps reuse `/api/school-routes/preview` with a journey ID. The endpoint verifies
sign-in and the owned `my_school_journeys` result, matches route ID and frozen route revision,
and maps only that snapshot's saved addresses. It does not fall back to the edited recurring
route or accept browser addresses. Existing assigned-route mapping stays compatible. Responses
remain no-store; numbered stops, estimated-position and road-access disclosures are preserved.

## Release boundaries

Apply the additive migration before the Driver and Student hosted deployments. Existing clients
and recurring assignments continue working. Missing daily RPCs show daily-unavailable feedback;
they must not erase or modify assignments. No environment variable, credential, provider, cron,
native permission or native rebuild is added. Client types include the private records and RPCs.

This increment records daily progress. It does not implement capacity/equipment validation,
school-contract eligibility, cross-service/ordinary ride-hailing reservations, live location,
parent access, incidents, handoff-person verification, daily reassignment/cancellation,
or emergency replacement bookings. Daily status correction is provided as described above; journey
cancellation and reassignment remain excluded. Staff remains responsible for operational scheduling and
customer requirements; software-test acceptance is not authorization to transport real children.
No false absence/completion should be used to clear a mistaken or interrupted real journey.
Recovery controls and actual-device acceptance require a separate bounded follow-up.

Daily snapshots and events have no automatic purge. Retention/deletion, privacy/authority and
incident preservation procedures remain prerequisites for real child data. Tests use synthetic
students and disposable PostgreSQL/browser fixtures, not production accounts or provider traffic.
See [release and acceptance](../operations/school-daily-journeys-manual-test.md).
