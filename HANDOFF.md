# Current engineering handoff

Updated: 2026-12-22. Production status distinguishes observed provider results from owner-reported
manual acceptance.

## Objective and checkpoint

Current objective: restore Community's public/member entrance separation, explicitly authorized by
the owner on 2026-12-22 after review of rollback commit `86b123d`. Local code preserves the public
design at `community.eshapp.com`, restores member email-link sign-in at `app.community.eshapp.com`,
waits for hostname resolution before admission/native listeners, and shows one success notice.
Web callbacks remain on their originating host; native callbacks retain the Community custom scheme.
Existing server admission and explicit product-session entry remain unchanged. No migration or new
environment setting is introduced. Owner commit/deployment and hosted/device acceptance are pending.
See [public entry architecture](docs/architecture/community-public-entry.md) and
[acceptance](docs/operations/community-public-entry-manual-test.md). Local verification is recorded below.

## Previous School release checkpoint

Daily School Journeys was released in commit `97caeae` on 2026-12-21. Driver records daily pickup,
drop-off, absence and finish against an existing assignment; School staff sees progress. Migration
`20261213000100_school_daily_journeys.sql` is applied remotely and linked history confirms it.
GitHub commit statuses report successful Driver and Student/School Vercel deployments. Owner reports
authenticated production manual acceptance PASS on 2026-12-22: School Admin showed updated status
after pickup and drop-off for both TEST students; the journey was then finished and confirmed. Exact
device/browser and route identifiers were not recorded.

School staff corrections are implemented in commit `e1db592` (`Add School daily journey staff
corrections`). The owner reports `main` was pushed to `origin/main` on 2026-12-22. The subsequent
button-spacing correction is committed as `fa9026d`; local Git now shows that HEAD matching the
recorded `origin/main` (no fetch or provider deployment verification during this task). Migration
`20261222000100_school_daily_journey_staff_corrections.sql` was applied remotely on 2026-12-22;
the dry run listed only that migration and the linked migration list confirmed it afterward. The
Vercel deployment for this commit and production correction acceptance have not been verified.
The RPC uses existing School reviewer admission, expected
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
[security-test evidence](docs/engineering/security-test-remediation.md). Unrelated worktree changes
remain preserved and uncommitted. No production application records were read.

## Repository state and preserved work

- Branch `main`, HEAD `fa9026d` (`fix(school): add spacing around student correction button`),
  matching locally recorded `origin/main`. Community entrance work remains uncommitted.
- A large pre-existing worktree includes daily School journeys, Admin/governance work, local/VPS
  tooling, configuration and documentation. All unrelated edits were preserved. The worktree also
  contained earlier RLS helper changes; these are part of the preserved security work.
- Separately preserved local security work touches root package scripts/lockfile, security SQL assertions,
  feature test SQL and runners, new two-tenant fixtures, regression/aggregate runners and engineering
  docs. These files were excluded from the School journey commit.
- Latest committed and remotely applied migration is
  `20261222000100_school_daily_journey_staff_corrections.sql`.
- The owner reports using TEST students for production acceptance. Codex did not access production
  records or populated environment files. The SQL regression used its disposable in-memory PGlite
  fixture; the separately authorized migration was applied remotely.

## Community verification observed (2026-12-22)

- From `apps/community`, `node ../../node_modules/vitest/vitest.mjs run src/lib`: PASS,
  5 files / 14 tests. The baseline had 9 passing tests and one stale web-only callback assertion;
  web, preview, localhost and native callback destinations now have explicit checks.
- `node tooling/scripts/community-entry-browser-check.cjs`: PASS, including an env-free Community
  production build, both host entrances at 320/414/1280px, cached-session public isolation, Sign in
  navigation, single success notice, email failure/retry, web callback/error, explicit entry/denial,
  sign-out, unrelated-product denial/session clearing, and simulated native redirect destination.
  No page errors or unhandled/live requests. Auth/data are intercepted fixtures, not database proof.
- `node node_modules/typescript/bin/tsc --noEmit -p apps/community/tsconfig.json`: PASS.
  `node node_modules/eslint/bin/eslint.js apps/community/src/app/page.tsx apps/community/src/lib/auth-redirect.ts apps/community/src/lib/invitation-callback.test.ts`:
  PASS with two existing image warnings and the root-run pages-directory advisory.
  `node --check tooling/scripts/community-entry-browser-check.cjs`: PASS.
- `node node_modules/vitest/vitest.mjs run apps/student-transportation/src`: PASS, 16 files / 89 tests.
- `node tooling/scripts/tenant-foundation-rls-check.cjs`: PASS, 7 tests in its network-disabled
  disposable PostgreSQL 17.6 fixture; container stopped/removed and tmpfs database discarded.
- Browser/server stopped; ignored `.cache/community-entry-check-*` build snapshots remain.
  No production records, populated environment files, mail, invitations or database mutations.
  No Git mutations or deployment by Codex. Physical Android/iOS, hosted Auth/provider settings,
  Community full-chain database authorization and production acceptance were not tested.

## Previous School verification (not rerun for Community)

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

Local Community entrance verification is complete. Owner reviews, commits and deploys the scoped
app/test/documentation changes. Follow the public entry acceptance
using existing TEST memberships; no new invitation or database push is required. Hosted mail,
redirect configuration and installed Android/iOS acceptance are unverified. Preserve all unrelated
Admin/security/VPS/configuration work. School staff-correction deployment and TEST acceptance remain
separate outstanding checks; its database migration is already applied. For later migrations follow
[database engineering](docs/engineering/database.md).

`docs/session-handoff.md` retains older detailed evidence and unrelated local work. Its older NEXT
steps are historical and superseded by this checkpoint.
