# School route assignments — first delivery

Assignment and Driver maps were owner-accepted in production at `3830a1d`. Historical pending
release instructions below are retained as regression references, not tasks to repeat.
For the new daily-recording increment, follow [daily journey acceptance](school-daily-journeys-manual-test.md).

## Driver School map acceptance (2026-12-12; local, release pending)

After owner deploys Driver, use the existing assigned Driver account. Open menu -> School Routes
-> Refresh school routes -> existing TEST A ROUTE -> Show route map. Do not recreate students,
change willingness or go Online for this test. Confirm numbered markers follow the saved list,
pickup/drop-off order, road geometry, estimated distance/time and approximate road-access notice.
Provider estimates may vary; do not require an exact duration or offset from a previous response.

Check narrow mobile width and map controls. Provider failure must give Retry route map within
that card while retaining stops/vehicle. Refresh must show current assignment; changed revision
must discard the previous preview and require a fresh map. Unassigned/archived/other-Driver routes
must not be accessible through the map endpoint. Viewing has no save/preference/trip lifecycle action.
No database push or new environment variable; existing Driver public mapping configuration is used.
Fixture regression command remains node tooling/scripts/school-route-assignments-browser-check.cjs.

## Correct-address map correction (2026-12-11; local, release pending)

After owner deployment, retain TEST A ROUTE's correct addresses and existing assignment. Retry route
map must show returned geometry instead of rejecting solely for a road offset above100m. It must
also identify the affected stop and approximate distance; provider estimates can change (latest
read-only observation166.485m, displayed167m). No address re-entry or new invitation is needed.
Edit route -> Suggest stop order must continue comparison with the same disclosure on relevant
current/proposed sequences. Applying still edits stop order only; only Save route persists it.
Confirm Driver/vehicle/dates unchanged. Missing/unusable routes and malformed responses still fail.
Reviewed-stop routing outside company School previews must retain its strict100m validation.

This supersedes the historical expectation below that TEST A ROUTE must remain blocked until
its correct address is changed. Geocoding/driving-network disagreement does not invalidate an address.

## Optional stop-order comparison acceptance (local feature, release pending)

No database migration. Owner deploys the scoped application change first. Use a clearly identified
synthetic route under the existing fleet-owning company; do not recreate access or Education.

1. School routes -> existing route -> Edit route. Before changing fields, select Suggest stop order
   below Stop order. Confirm loading then current/proposed estimates and ordered stops, or a useful
   failure/no-faster-result message. A suggestion is optional; manual ordering remains available.
2. Confirm every pickup precedes that student's drop-off. Review school arrival times, onboard
   needs and capacity yourself. Times exclude Driver approach, live traffic and boarding.
3. Keep current order closes comparison without saving. Retry comparison; Use suggested order
   changes editor only. Confirm Driver, vehicle and service dates remain unchanged. Saved card and
   Driver app must still show the previous order until Save route succeeds.
4. Save route explicitly, refresh and confirm order persistence and existing Driver receipt.
   Restore original order if the synthetic assignment remains in use. Do not alter willingness.
5. Changing editor details must disable suggestions and discard old results until saved. A stale
   saved revision must ask for refresh rather than applying a result to a different revision.
6. Provider failure, unreachable roads, malformed response, or road-point rejection must retain
   saved route and assignment. TEST A ROUTE's previously observed217m offset is expected to fail
   until its actual street entrance is verified; do not weaken the existing100m check.

Automated fixture check: node tooling/scripts/school-route-assignments-browser-check.cjs.
Scoped tests cover school-stop-order, school-order-preview and school-routes suggest/preview APIs.
Fixture checks do not establish authenticated production acceptance or live trip execution.

## Assignment navigation correction (2026-12-09; local, not deployed)

Existing Yahooemail test route: TEST A ROUTE, draft,2 students,Dec6–29,07:00–08:30,
America/New_York. Owner enabled the School pilot and explicitly granted existing member
koach2025@gmail.com Internal enrollment staff and Reviewer access. Education remains separate.
Do not recreate either tenant's saved routes or repeat accepted access setup.

After owner deploys the correction, test only the existing saved route:

1. school.eshapp.com/admin -> Yahooemail -> School routes. On TEST A ROUTE click
   **Assign Driver and vehicle**. Assignment status must receive keyboard focus and be visible
   immediately, without hunting through student cards. Opening it must not change Draft or save.
2. Choose **Assign to Driver and vehicle** in Assignment status to reveal the existing selectors.
   Inspect real resource names/willingness before deciding to save; no resource is auto-selected.
   This navigation correction grants no permission or new fleet access.
3. Click **Edit route** from the same saved card: Route name must receive focus and be visible,
   with saved students/addresses/schedule preserved. Test repeated clicks and narrow screens.
4. Close editor without saving if this is only navigation acceptance. A save/assignment requires
   the ordinary explicit workflow. Do not mistake an opened editor for a confirmed assignment.

Map production failure remains separately undiagnosed. Its deployed UI rendered controlled
failure/retry and synthetic geometry in an intercepted public-build test, not the real saved-route
endpoint. Do not claim this navigation patch fixes geocoding/provider/authentication failures.

The older release/setup sections below retain historical evidence, not new setup to repeat.

Owner-reported production map display PASS after push2e055cd ("BOOM!",2026-12-05), using existing
TEST SCHOOL ROUTE DEC. Preserve that route and continue Driver/vehicle assignment; do not repeat
student entry or map setup. Estimated-label details and Driver assignment are not separately accepted.

Source pushed as f48368a (main/origin confirmed); hosted Ready not yet confirmed.
2026-12-01: owner paused hosted testing pending the address-finder correction. Local follow-up
reuses the existing picker with automatic suggestions; release that correction before resuming.
Local verification PASS:61 unit/API tests, Student lint/types, env-free production builds,
expanded assignment browser and existing customer address/preview lifecycle browser regression.
This tests assignment preparation, not student transport or
daily execution. Existing intake/maps and legacy saved planning records are retained.

## Release order

Owner confirmed a dry-run listing only `20261127000100_school_route_assignments.sql`, followed
by successful application (Applying migration / Finished supabase db push). Do not reapply it.
Owner runs all Git/deployment commands. Confirm Student and Driver Production Ready at f48368a
from the normal GitHub workflow before testing. Do not repeat the completed source push.
No new environment variables, service keys, Auth changes or native build. Existing Mapbox config
is used for the optional staff preview; missing mapping does not prevent draft persistence.

## One coherent test

Use two browser tabs, Staff and Driver; no terminals or Supabase Studio are needed for this manual
test. Keep the existing staff session if it is the admitted account. Actual same-company Driver
email is not recorded in this handoff: select a known existing active ESH Education Driver, not
the school/customer email. If none exists, report that actual setup gap instead of inventing one.
Record each numbered step as PASS / FAIL / NOT RUN and retain the route name and chosen resources.

1. Staff: https://school.eshapp.com/admin?section=routes, admitted reviewer
   ishmaelkosh@gmail.com, ESH Education. Click **School routes**, then **New school route**.
2. Enter a clearly labelled TEST route. Use the existing request list if useful, or add students
   directly. Test a variable group (for example two or four). Type at least three characters in
   Home pickup address and choose the suggested complete street address. Repeat in School address,
   choosing different schools as needed. Suggestions appear automatically in these same fields;
   no second address box or Search click required. Confirm selecting one student's address leaves
   the others unchanged. Optional transportation instructions are ordinary text. No policy setup/reviews.
3. Set service date range, local time zone, days, and start/finish time. Open Stop order only if
   the default pickup/drop-off order needs changing. Each student must be picked up before their
   own drop-off. Save as Draft. Reload the page and confirm it persists; do not repeat intake.
4. Driver: https://driver.eshapp.com, sign in using an existing active Driver belonging to the
   SAME company. Do not assume a school/customer/staff email is also a Driver. Menu ->
   **School Routes** -> enable **Accept new school route assignments**.
5. Staff: refresh School routes, Edit route, choose Assign to Driver and vehicle. Explicitly
   select that willing Driver and an active company vehicle. Nothing is automatically selected.
   Save. If none are listed, stop and inspect the company's actual fleet/Driver setup; do not
   grant roles, fabricate compliance, or create duplicate accounts to make the test pass.
6. Driver: Refresh school routes. Confirm route, assigned vehicle, recurring times, all student
   pickup/drop-off stops and supplied instructions. Turn willingness off. The existing route
   MUST remain; only new assignment eligibility changes. Reload and confirm both persist.
7. Staff: optional Show route map on saved route. Loading and then the map or a visible error must
   appear directly under that card's button, even with the editor open. Retry route map must retry
   without changing/recreating the saved route. Record exact error text if it fails; stop number
   corresponds to the saved Stop order. It uses the saved stop order and precise street
   address resolution, not automatic optimization or a declaration of physical stop safety.
   Check Copy for return journey: copied students, return direction, draft state, no resource
   auto-assignment. Set actual afternoon times before saving a separate return template.
8. Cleanup TEST routes explicitly: Edit route -> Archive -> Save. Driver refresh removes them;
   immutable revision history remains. Restore Driver's original willingness setting. No real
   bookings, payment or notifications are created by this test.

## Additional acceptance checks

Current owner checkpoint (2026-12-05): existing TEST SCHOOL ROUTE DEC card is draft,2 students,
2026-12-04..15,07:00..08:30,America/New_York. Saved-card visibility confirmed; map display did
not show a result. Release the local inline-preview/error correction before retrying that same
card. Do not repeat student entry or claim the live provider failure is already diagnosed.

Subsequent diagnosis: provider confirmed a medium-confidence/interpolated address result for the
suspected second stop. Local preview-only correction accepts and clearly labels estimated street
positions, preserving strict legacy intake. Actual corrected helper/provider lookup returned a
four-stop road route for the supplied addresses; authenticated production endpoint acceptance
awaits source release. After that release, retry the SAME route without re-entering students or
changing addresses. Confirm the map and estimated-stop disclosure appear. No DB migration.

- Saved route: edit and save a small TEST instruction change; refresh and confirm both assignment
  and change persist. Do not select Draft merely to edit an assigned route.
- Address finder: test mouse selection and ArrowDown/Enter; Enter selects without submitting the
  route. Editing the query clears old suggestions; Escape dismisses them. A failed search retains
  typed text with Retry address search. Existing saved/imported addresses remain visible on reopen;
  refreshing does not force address re-entry. Legacy customer intake retains its existing search.
- Group flexibility: use different school addresses; add/remove an extra synthetic student on a
  TEST draft and verify the stop list follows it. Save/reload; there is no fixed three-student rule.
- Return copy: set afternoon times before saving; morning times are copied as a starting value,
  not automatically converted. Inspect that pickups use schools and drop-offs use homes.
- Manual change: if another willing same-company test Driver is available, explicitly reassign
  the TEST route. On refresh, the old Driver loses it and the selected Driver gains it. Otherwise
  mark reassignment NOT RUN; do not create an account solely to claim the test passed.
- Existing functionality: existing request map still opens; Driver Preorders and existing ride
  offers remain separate. Do not create a live ride/payment just for regression checking.
- Any failed step: record the numbered step and exact visible error. Do not repeatedly recreate
  students, requests or routes. Stop dependent steps until the cause is understood.

Suggested software-only test: name TEST SCHOOL ROUTE DEC01, service2026-12-01..04,
America/New_York,07:00..08:30,Mon-Fri, synthetic names and permitted test addresses. Example
return times15:00..16:30. These are test inputs, never a customer schedule or transport approval.

## Automated evidence and limits

`node tooling/scripts/school-route-assignments-sql-check.cjs` executes actual migration SQL in an
isolated embedded PostgreSQL test DB. Uses the same already-installed local PGlite dependency as
existing Student SQL checks under tmp/native-push-sql; no production or external provider access.
`node tooling/scripts/school-route-assignments-browser-check.cjs` builds env-free Student/Driver
source snapshots and checks intercepted synthetic accounts, failed-save retry, persistence,
manual selection, return copy, Driver display/opt-out and responsive layouts. No populated env
files or native directories are copied. Screenshots: ignored tmp/school-assignment-evidence.
Focused shared/Student unit and preview API tests also cover multiple schools and provider
waypoint batching. Fixtures do not certify real account admission or full Supabase concurrency.

No daily start/boarding/drop-off/completion controls, live school GPS, parent access, school-route
payment/earnings, automated daily generation or emergency booking is implemented here. Capacity,
contract eligibility and ordinary ride-hailing overlap are NOT certified by assignment save.
Those execution gates must be completed before using these assignments for operational release.
