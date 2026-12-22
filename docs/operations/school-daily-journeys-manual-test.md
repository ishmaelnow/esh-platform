# Daily school journeys: release and acceptance

This is a software-only TEST acceptance of daily recording. Existing production assignment/maps
were accepted at `3830a1d`; do not recreate tenants, invitations, fleet, students or map setup.
Daily journey migration `20261213000100_school_daily_journeys.sql` was applied to the linked remote
database on 2026-12-21; `supabase migration list --linked` confirmed it in both local and remote
history. Commit `97caeae` was pushed to `main`; GitHub reports successful Driver and Student/School
Vercel deployments. The owner reported authenticated TEST-student acceptance PASS on 2026-12-22.
The staff-correction extension described below is currently local and has not been deployed or
production-tested. Current work and evidence are in `../HANDOFF.md`.

## Release sequence

From `C:\Users\koshi\esh-platform` in the owner's authenticated shell, first run:

```sh
pnpm exec supabase db push --dry-run
```

For the staff-correction extension, only
`20261222000100_school_daily_journey_staff_corrections.sql` should be pending. Stop and inspect any
different list. The owner reviews the dry run and runs migration/deployment commands. The journey
and assignment migrations are already applied; do not reset or reapply previous migrations.

The intended-only preview, migration application and source deployment for the original daily-
journey release are complete. The correction migration and Student/School source deployment remain
local release work. The owner verifies the intended-only migration preview and deploys the
Student/School source before running the correction acceptance below; the Driver app has no source
change in this increment. No new configuration, service key, Auth setting, notification setup,
native binary or provider is needed. Keep unrelated Admin/governance/VPS/configuration edits out of
feature staging.

For application rollback, restore the preceding hosted release and preserve the additive tables
and event history. Reverting the UI does not finish active journeys or erase records. Do not drop
tables, rewrite events or mark real students absent to clear a failed test.

## Existing-account acceptance

Use the same fleet-owning company and existing assigned Driver as the accepted map test. Staff:
`https://school.eshapp.com/admin` -> existing operator -> School routes. Driver:
`https://driver.eshapp.com` -> menu -> School Routes. Keep working authenticated sessions.
Only synthetic, clearly labelled TEST students may be used for this software check.

1. Confirm the intended recurring route, Driver, vehicle, service date range, weekdays and time
   zone. Start route appears only on a service day in that route's zone. Do not alter a saved
   customer schedule merely to make today eligible. If needed, use an explicitly designated
   synthetic test template through normal staff controls; no SQL seeding or identity duplication.
2. Driver: Start route once. Confirm the dated In progress card, frozen vehicle/instructions and
   full stop list. Reload/reopen: recover the same journey. Starting twice must not create two
   occurrences. Willingness and ordinary Online/Offline status must remain unchanged.
3. Finish route must be disabled while any stop is pending. Each drop-off is disabled until its
   own pickup is recorded. Record one TEST pickup; refresh and confirm it persists.
4. Confirm another TEST student Absent. Both that student's pickup and drop-off show Absent;
   other students stay unchanged. Canceling the absence confirmation must perform no action.
5. Staff: Daily journey progress -> Refresh daily progress. Confirm the same route/date/Driver/
   vehicle and per-student statuses. Date selection shows only that selected tenant/date; blank
   shows today plus unfinished prior-day journeys. This is reported progress, not GPS tracking.
6. Driver: Show route map inside the daily card. Confirm numbered frozen stop order and the
   existing road-access/estimated-position notices. A provider failure preserves progress and
   offers map retry; viewing a map creates no event or assignment edit.
7. Record the remaining synthetic pickups/drop-offs, then explicitly Finish route. Confirm
   Finished, finish time and no further action buttons. Staff refresh must agree. Refresh/reopen
   again: no second Start for that route/date. The recurring assignment remains assigned.
8. A separately assigned return template can start independently after the first journey ends.
   Finish any synthetic return journey started for testing. No ordinary ride booking, fare,
   earnings, notification or availability change should occur.

Record PASS / FAIL / NOT RUN for each step, actual commit/device and cleanup. Preserve completed
TEST history. Restore any temporary template fields or willingness settings changed deliberately
for the test. Do not archive the already accepted shared test route without owner direction.

## Staff correction acceptance

Run these steps only after the correction migration and Student/School app are deployed, using an
explicitly synthetic TEST route and TEST students. The feature changes retained production journey
records; never use a real student to exercise it.

1. Open **Daily journey progress** as an admitted School reviewer. On an in-progress TEST journey,
   choose **Correct student status** for one student. Confirm the selected status applies to that
   student's pickup and drop-off together.
2. Choose a different status and one required reason: Driver-reported error, staff-verified error,
   or late status entry. Save and confirm the corrected status and a dated entry appear in **Staff
   corrections**. Refresh; both the status and correction history must persist.
3. Cancel another correction before saving and confirm no state or history changes. Confirm a
   correction to the already-recorded status cannot be submitted.
4. Open the journey in two staff tabs. Save a correction in one tab, then submit a stale correction
   from the other. The stale write must fail and require refresh; it must not overwrite newer state.
5. On a completed TEST journey, confirm the correction menu offers only resolved statuses. Correct
   a TEST student's resolved status and verify the journey remains Finished with its original finish
   time. It must not allow resetting to Pending or reopening the journey.
6. Confirm the correction history shows the corrected student's status, reason category and time.
   The isolated SQL regression verifies the immutable event and tenant audit actor/privacy contract;
   do not query private event tables directly through the production client.

Do not force a network interruption in production to test retry behavior. The local SQL/browser
harnesses cover lost-response replay, stale revisions, reason validation, tenant reviewer isolation,
and immutable correction events. Production acceptance of this extension remains pending.

## Failure and isolation checks

Prefer isolated fixtures for deliberate failures; never interrupt actual child transportation.

- Failed start before commit: refresh and retry unchanged; one occurrence, same request key.
- Lost response after committed pickup: refresh recovers Picked up without a duplicate event.
  Do not choose a different action while the result is unknown. A full restart loses the local
  retry key; inspect server progress before proceeding.
- Network stalls resolve to useful feedback rather than permanent busy state. Read failure or
  revoked access clears private daily results. A late response cannot restore an old scope.
- Two tabs: the stale daily revision must fail until refreshed. Two Drivers cannot execute
  simultaneous school journeys with the same vehicle; one Driver cannot have two active ones.
- Edit/archive/reassign a TEST recurring template after starting: its frozen daily details and
  original Driver stay intact. A new Driver gets no access to that other Driver's journey and
  cannot start a duplicate occurrence for today. No silent daily resource change.
- Unrelated tenant reviewer, ordinary customer, other Driver, anonymous caller and suspended or
  unverified identity receive no private daily data or mutation authority. Direct table writes,
  helper RPC calls and event changes remain denied.
- Check 320px, 414px and desktop, foreground/background, connectivity recovery and actual
  installed-device touch behavior. Fixtures do not certify physical handoff or background GPS.

## Automated checks

```sh
node tooling/scripts/school-route-assignments-sql-check.cjs
node tooling/scripts/school-route-assignments-browser-check.cjs
```

SQL runs the actual assignment, daily-journey and staff-correction migrations in disposable embedded
PostgreSQL with minimal legacy stand-ins and no remote connection. It is not full production
migration-chain or real concurrent-session certification. The browser harness builds env-free Driver/Student snapshots,
intercepts synthetic Auth/data/provider responses and exercises assignment regressions plus daily
lifecycle/recovery. It refuses occupied ports and stops only its own servers. Screenshots live in
ignored `tmp/school-assignment-evidence`, including daily active staff/Driver and finished Driver.
Unit/API tests cover projection validation, correction history and frozen-map authorization without
production write RPCs.

No cross-service reservation, live school location, parent notification, operational compliance,
capacity or daily correction/cancellation procedure is certified by these tests. See the
[daily-journey architecture](../architecture/school-daily-journeys.md) for precise boundaries.
