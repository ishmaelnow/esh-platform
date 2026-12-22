# Current engineering handoff

Updated: 2026-12-22. Production status distinguishes observed provider results from owner-reported
manual acceptance.

## Objective and checkpoint

Daily School Journeys was released in commit `97caeae` on 2026-12-21. Driver records daily pickup,
drop-off, absence and finish against an existing assignment; School staff sees progress. Migration
`20261213000100_school_daily_journeys.sql` is applied remotely and linked history confirms it.
GitHub commit statuses report successful Driver and Student/School Vercel deployments. Owner reports
authenticated production manual acceptance PASS on 2026-12-22: School Admin showed updated status
after pickup and drop-off for both TEST students; the journey was then finished and confirmed. Exact
device/browser and route identifiers were not recorded.

Current objective: implement staff-supervised corrections for a student's paired daily status.
Migration `20261222000100_school_daily_journey_staff_corrections.sql` was applied remotely on
2026-12-22 after the dry run listed only that migration; the linked migration list then confirmed
it. Student/School UI changes remain local and uncommitted, so the production interface does not
yet expose the feature. The RPC uses existing School reviewer admission, expected
revisions, idempotent request keys, controlled reason codes, append-only events and tenant audit.
Finished journeys remain finished and cannot be corrected to pending. Parent tracking remains
paused. Current source and boundaries are in [the architecture](docs/architecture/school-daily-journeys.md)
and [manual acceptance](docs/operations/school-daily-journeys-manual-test.md). No GPS tracking,
notifications, booking/payment flow or production readiness is implied.

The repository's permanent migration review requirement and security-test remediation are preserved
as separate local work. Review migration history, effective schema, later patches, RLS/grants,
dependent applications and security requirements before changing any migration; use existing
regressions and state any coverage gap. See [repository instructions](AGENTS.md#implementation-and-security-conventions),
[database migration discipline](docs/engineering/database.md#migration-and-type-discipline), and
[security-test evidence](docs/engineering/security-test-remediation.md). No Git mutation, app
deployment or production correction test was performed for this increment; unrelated worktree
changes remain preserved. The migration command reported successful application; no application
records were read.

## Repository state and preserved work

- Branch `main`, pushed HEAD `97caeaede2f9f1c1fb88182a05ed43b305f90fbe`; push completed to
  `origin/main`.
- A large pre-existing worktree includes daily School journeys, Admin/governance work, local/VPS
  tooling, configuration and documentation. All unrelated edits were preserved. The worktree also
  contained earlier RLS helper changes; these are part of the preserved security work.
- Separately preserved local security work touches root package scripts/lockfile, security SQL assertions,
  feature test SQL and runners, new two-tenant fixtures, regression/aggregate runners and engineering
  docs. These files were excluded from the School journey commit.
- Latest committed migration is `20261213000100_school_daily_journeys.sql`; latest remotely applied
  migration is `20261222000100_school_daily_journey_staff_corrections.sql`. The latter file remains
  local/uncommitted while the database migration itself is applied.
- The owner reports using TEST students for production acceptance. Codex did not access production
  records or populated environment files. The SQL regression used its disposable in-memory PGlite
  fixture; the separately authorized migration was applied remotely.

## Verification observed

- `node tooling/scripts/school-route-assignments-sql-check.cjs`: PASS; isolated PGlite migration
  fixture exercises the recurring assignment and daily journey lifecycle, access denials, retries,
  revisions, snapshots and audit. This is not a full Supabase migration replay or concurrency test.
- `node node_modules/vitest/vitest.mjs run apps/student-transportation/src packages/platform/supabase/src/school-journeys.test.ts packages/platform/supabase/src/school-routes.test.ts apps/driver/src/app/api/school-routes/preview/route.test.ts`:
  PASS, 19 files / 117 tests, including Student colocated tests.
- `node tooling/scripts/school-route-assignments-browser-check.cjs`: PASS. Student and Driver
  env-free production builds passed; saved-card/assignment/map checks passed; daily start retry,
  lost committed pickup recovery, stop state dependencies, absence, finish, staff progress, revoked
  access clearing, staff correction with lost-response idempotent retry, responsive layouts and
  unchanged recurring assignment passed. The harness returns valid synthetic Mapbox style and
  traffic TileJSON fixtures; page-error assertion passed.
- `corepack pnpm --filter @esh-platform/supabase test`: PASS, 9 files / 62 tests. Student
  colocated tests: PASS, 16 files / 89 tests (previous checkpoint; no Student test source changed
  in the final required-reason selection adjustment). Student Transportation and Supabase
  lint/typecheck passed at this checkpoint.
- Package checks: Student Transportation lint/typecheck passed; Supabase lint/typecheck passed; Maps
  lint/build passed; Driver typecheck passed. Driver package lint failed on 11 generated/native
  JavaScript files outside TypeScript project service coverage. The first root-level targeted ESLint
  attempt also failed because its project service excludes the standalone harness script.
- GitHub CI run `50924674531` for `97caeae` FAILED before project verification: dependency install
  requires Node >=22 for `@capacitor/cli@8.5.0` but workflow selects Node 20.19.0; Supabase config
  validation rejects the committed `[inbucket]` section under CLI 3.7.0. These workflow/config
  files were not part of the School journey commit. Vercel Driver and Student/School statuses are
  success; other configured Vercel apps also reported success.
- No production records or populated environment files were read. Browser artifacts may exist under
  ignored local temp paths.
- Coverage gap: the PGlite runner applies the actual assignment, daily-journey and correction
  migrations against minimal stand-ins; it is not a full Supabase migration-chain replay or
  concurrency test. Effective deployed function/grant/RLS behavior was not separately inspected.
  No production records were read.

## Next action

The correction migration is applied. Next, the owner can push the reviewed code and deploy the
Student/School application, then run the documented correction acceptance with synthetic TEST
students. Do not treat the database migration alone as production feature availability. Separately
fix the existing CI Node/config blockers before relying on GitHub CI. Preserve unrelated
Admin/security/VPS/configuration work. For any later migration, follow
[database engineering](docs/engineering/database.md).

`docs/session-handoff.md` retains older detailed evidence and unrelated local work. Its older NEXT
steps are historical and superseded by this checkpoint.
