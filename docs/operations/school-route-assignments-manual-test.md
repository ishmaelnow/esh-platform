# School route assignments — first delivery

Local implementation; not deployed. This tests assignment preparation, not student transport or
daily execution. Existing intake/maps and legacy saved planning records are retained.

## Release order

Owner confirmed a dry-run listing only `20261127000100_school_route_assignments.sql`, followed
by successful application (Applying migration / Finished supabase db push). Do not reapply it.
Owner runs all Git/deployment commands. Next deploy Student and Driver via the normal GitHub workflow.
No new environment variables, service keys, Auth changes or native build. Existing Mapbox config
is used for the optional staff preview; missing mapping does not prevent draft persistence.

## One coherent test

1. Staff: https://school.eshapp.com/admin?section=routes, admitted reviewer
   ishmaelkosh@gmail.com, ESH Education. Click **School routes**, then **New school route**.
2. Enter a clearly labelled TEST route. Use the existing request list if useful, or add students
   directly. Test a variable group (for example two or four) with individual home and school
   addresses. Optional transportation instructions are ordinary text. No policy setup/reviews.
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
7. Staff: optional Show route map on saved route. It uses the saved stop order and precise street
   address resolution, not automatic optimization or a declaration of physical stop safety.
   Check Copy for return journey: copied students, return direction, draft state, no resource
   auto-assignment. Set actual afternoon times before saving a separate return template.
8. Cleanup TEST routes explicitly: Edit route -> Archive -> Save. Driver refresh removes them;
   immutable revision history remains. Restore Driver's original willingness setting. No real
   bookings, payment or notifications are created by this test.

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
