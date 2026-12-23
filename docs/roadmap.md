# Product and Platform Roadmap

Engineering checkpoint (2026-12-22): the owner reports authenticated production acceptance PASS for
Daily School Journeys: School Admin showed updated status after pickup and drop-off for both TEST
students, and the journey was finished. See the current [handoff](../HANDOFF.md) for evidence limits.
The knowledge-base survey and subsequently authorized [RLS denial-helper correction](engineering/rls-helper-verification.md)
are also recorded; the helper correction is verified locally (7 tests passed in an isolated foundation
fixture), with no policy or product scope change. See the [engineering knowledge base](engineering/README.md) and
[HANDOFF.md](../HANDOFF.md) for repository/release state and
[the evidence register](engineering/investigation.md) for confirmed gaps. Historical milestone and
release-gate sections below are retained; they must not override newer source evidence or imply
that local daily journeys are deployed. No product scope or production state changed in this audit.

Released work (2026-12-21, `97caeae`): Driver starts a dated assignment snapshot, records
pickups/drop-offs or absences, and finishes only after every student is resolved. Staff sees
tenant-scoped daily progress. Recurring assignments remain unchanged. Migration
`20261213000100_school_daily_journeys.sql` is applied; Driver and Student/School Vercel deployment
statuses succeeded. Owner-reported authenticated production acceptance passed on 2026-12-22; details
and evidence limits are in `session-handoff.md`. See
`architecture/school-daily-journeys.md` and `operations/school-daily-journeys-manual-test.md`.
Live GPS, parent access, cross-service reservations, capacity/contract eligibility, incidents,
notifications and other exclusions remain separate future scope. Staff-supervised student-status
corrections are implemented and locally verified as a separate increment, not deployed or
production-tested; parent tracking remains paused. See the feature architecture and manual test.
This software increment
does not establish readiness for actual child transportation. GitHub CI for the release failed
before test execution because of existing Node/Supabase CLI configuration mismatches. Accepted maps
need no repeat setup.

Accepted Driver improvement (2026-12-12): owner reports School assignment map working as expected
after release3830a1d (main/origin confirmed). Read-only map uses saved stop order, assigned-Driver
authorization and shared mapping,
with numbered stops, distance/time and road-access warnings. No ordinary ride offers/trip controls,
new schema or assignment changes. Hosted School map/suggestion PASS; owner saved suggestion and
confirms Driver receipt and hosted map. Daily execution/live tracking remain future scope.
Current checkpoint is in session-handoff.md; no repeated release/setup required.

Current correction (2026-12-11): owner authorized fixing the100m company School preview rejection.
Local maps/suggestions now retain valid route geometry with stop-specific road-offset disclosure;
addresses/assignments unchanged. Existing reviewed-stop routing remains strict by default. No schema
change. Same-address live provider/helper reproduction passes preview and still fails reviewed mode.
Release/verification checkpoint: session-handoff.md; owner Git/deployment remains required.

Current local feature (2026-12-09): optional School stop-order suggestion/preview implemented with
explicit acceptance into editor, then separate existing Save. Existing fleet, authorization and
road-point checks retained; no migration or auto-assignment. Bounded overlapping search windows
support larger groups without a student-count cap; no global optimum claim. Static driving estimates
exclude approach, traffic, boarding and school deadlines.22 scoped tests, lint/typecheck, env-free
Student/Driver builds and browser regression PASS. Production remains89c17aa; owner release pending.
Owner-confirmed Driver receipt of TEST A ROUTE already PASS. Current checkpoint: session-handoff.md.

Hosted assignment checkpoint (2026-12-09): after owner deployment89c17aa, School portal under
Yahooemail listed existing Driver/fleet and owner saved TEST A ROUTE assigned to Ish Coach and
VHUU. Real same-operating-company assignment/card PASS; no duplicated fleet or Education move.
Next existing Driver app School Routes receipt; map and daily execution not inferred passed.

Current bounded implementation (2026-12-09): owner authorized correction of buried School
assignment controls. Local saved-card Assign Driver and vehicle action opens/focuses Assignment;
Edit route opens/focuses Route name. No auto-assignment/save or permission/schema/map changes.
Lint/syntax, env-free Student/Driver builds and expanded320/414/1024 browser regressions PASS.
Owner committed/pushed89c17aa; Student Ready/hosted acceptance pending; no DB push.
Intercepted fixtures, not production account tests. Resume existing TEST A ROUTE after deployment.
Exact checkpoint: session-handoff.md. Education remains separate; existing operator fleet reused.

Current diagnostic checkpoint (2026-12-09): owner now tests School service within the existing
fleet-owning Yahooemail context; Education stays separate, no duplicate fleet/new tenant needed.
Owner enabled existing pilot/staff/Reviewer controls and saved TEST A ROUTE (draft,2 students).
Assignment discovery and map reported blocked. Deployed public editor tested with synthetic data:
Assignment is present but far below viewport in long form; Edit has no explicit scroll/focus.
Inline map failure/retry and fixture rendering pass; real saved-route/provider failure unproven.
No application code or production records changed by diagnosis. Exact evidence/limits and approval
boundary are in session-handoff.md. Do not resume Education fleet onboarding or repeat saved setup.

Current accepted checkpoint (2026-12-06): owner completed Education's existing Transportation
setup: Platform grant + driver/vehicle management -> tenant workspace enabled -> existing owner
ishmaelkosh@gmail.com enrolled as Transportation administrator -> recovery/password update ->
successful sign-in and explicit Education operation entry at transportation.eshapp.com. Populated
Education dashboard and audit supplied. No source/migration/deployment change was needed.
Existing ESH software is reused; fleets remain separated by tenant. Education last inventory has
no Drivers/vehicles/applications; Yahooemail resources were NOT imported/shared. Next inspect
Education Drivers/Applications and Vehicles, then guide existing onboarding before school assignment.
No new implementation authorized. Exact steps/accounts/URLs/limits: session-handoff.md current
resume checkpoint. Browser discrepancy deferred; no repeat recovery/grants or speculative auth fix.

The following December5 reconciliation describes the PRE-ENABLEMENT inventory, not current state.

Current reconciliation (2026-12-05): owner production queries confirm two tenants in the SAME
tenant foundation. Yahooemail owns the existing fleet; ESH Education owns the saved school route,
has no fleet/applications, and has driver.management/vehicle.management disabled, Transportation
workspace disabled and no product entitlements. Separate Student pilot admission is enabled.
Existing Platform Grant/Enable drivers/Enable vehicles and tenant governance enable/enroll controls
support Education's own management setup; their production execution remains NOT RUN. Original
workspace migration backfilled existing Transportation access while newly provisioned tenants
start disabled. Do not treat this configuration as proof of a missing fleet-sharing architecture.

The previous ownership-transition proposal was PREMATURE and is ON HOLD. Owner keeps a distinct
Education fleet as an option; no tenant merge, route/fleet transfer, duplicate existing Driver,
cross-tenant grant or new registry is authorized. Owner subsequently completed the existing
enablement path as recorded above. Enable drivers changes management,
not app.driver; do not speculate about that flag's necessity. See authoritative session-handoff.md
checkpoint and architecture/school-route-assignments.md. Preserve unrelated local work and live apps.

Hosted checkpoint (2026-12-05): owner pushed2e055cd and reports "BOOM!" after the existing saved
school route map retest. Reported map display accepted; no student/address/route recreation or
repeat geocoding troubleshooting. Next manual Driver/vehicle assignment and existing Driver app
display. Daily execution/tracking remains future scope; no operational acceptance inferred.

Historical implementation evidence (release/map acceptance completed above): live provider metadata established the route-preview mismatch: one selected
street address is medium-confidence/interpolated, rejected by precise legacy rules. Local explicit
company-preview mode now includes provider-estimated street positions with visible stop labels;
legacy precise intake is unchanged. Actual corrected helper/provider returned a four-stop route
for the supplied addresses.29 focused tests, browser regressions, both env-free builds and scoped
lint/types PASS. Owner source release and same-saved-route production retest are next. No DB push.

Historical map-display correction (completed, superseded by hosted PASS above): owner saw TEST SCHOOL ROUTE DEC with2 synthetic students,
but map action has no visible result. Local inline card preview/loading/error/retry and safe
stage diagnostics implemented;9 focused tests, browser regressions, Student lint/types and both
env-free builds PASS. Owner source release is next, then retry the SAME route. Actual hosted
provider failure cause remains unconfirmed. No new migration or data recreation. See handoff.

Immediate correction (2026-12-01): owner paused hosted assignment tests until School Routes uses
the existing address finder at initial entry. Local follow-up reuses the Student picker/API with
automatic home/school suggestions and existing save contract, not a future rebuild.61 focused
unit/API tests, Student lint/types, env-free Student/Driver builds, expanded assignment browser
and original customer-browser regressions PASS. Owner source release is next; no new migration,
provider, keys or Driver changes. Owner pushed it as fc9f01f; current map correction is above.

Current priority (2026-11-27): owner-approved company-managed School Routes in existing ESH.
Receive students -> organize recurring routes -> staff explicitly selects willing existing Driver
and vehicle -> existing Driver app shows the assignment. Variable group sizes and destination
schools; assignments persist until manually changed. No district-policy creation or legacy review
registry prerequisite in this normal flow. Existing intake/maps/reviews are preserved.
First local increment is assignment preparation with scoped access, immutable revisions and
Driver opt-in/display. Local SQL,123 distinct unit/API tests across focused runs, env-free Student/
Driver builds and responsive browser acceptance PASS (2026-11-30). Owner confirmed intended-only
dry-run and successful application of migration20261127000100. Application source deployment and
hosted checks are next; do not repeat the migration. Git now confirms main/origin f48368a;
Student+Driver Production Ready and hosted assignment acceptance remain unconfirmed. Verification checkpoint:
docs/session-handoff.md. Architecture: architecture/school-route-assignments.md.
Next delivery: dated execution snapshots, individual student pickup/absence/drop-off, actual
capacity/cross-service scheduling checks, authorized tracking. Emergency ride-hailing requires an
explicit staff action and no duplicate student transport. None of these execution features is
claimed by the first assignment increment. Owner performs migration/Git/deployment commands.

The following 2026-11-26 research direction is historical and superseded by the firsthand model.

Current priority (2026-11-26): real district workflow research before more implementation or tests.
Owner rejected tedious staff UX and directed us to start from an actual district/company document.
Ephrata's proposed BlueCap agreement has now been read in full (PDF42–52); clause references,
source limitations and next owner workflow review are in docs/session-handoff.md. Do not turn one
example's terms into universal school constraints or invent intake/approval steps. App changes
remain on hold. The deployed TEST schedule and all saved reviews remain intact.

Retained pilot checkpoint (2026-11-26): UX is an explicit acceptance requirement. Guided planning and
school-specific rules are Production Ready atd0b834c; owner has saved the first hosted TEST
schedule draft. Approval/manifests and hosted v2 policy selection remain untested. Do not resume
manual acceptance until the owner agrees the workflow. Before routine-use acceptance,
reduce repeated school setup, show only the current task, separate optional resource assignment
and plan safe server-persisted progress. These UX follow-ups are proposed, not already implemented.

Current priority (2026-11-24): school-owned Student planning constraints, following owner's
correction that UI simplification alone did not address fixed rules. Local v2 policies configure
optional base/equipment qualifications, route attendant minimum, loading procedure and whole-term
versus per-service-date review coverage. Dedicated student needs/capacity/date validity/isolation/
immutable history remain enforced. Legacy policies retain their interpretation unless explicitly
revised. Owner confirmed intended-only dry-run and successful application of migration20261122000100.
Guided request/stops/schedule work is deployed; see the newer hosted acceptance checkpoint above.
See current handoff and policy acceptance instructions. Older no-migration notes concern layout only.

Current priority (2026-11-21): owner authorized implementation of the simpler Student planning
flow. Local code now provides Review request -> Review stops -> Schedule/resources, reuses exact
saved reviews, saves missing reviews inline and carries bindings into a generated-reference draft.
Policies/resources remain reusable school setup; explicit identity/site/authority and server safety
gates remain. Local verification and owner release checkpoint: docs/session-handoff.md. No migration
or live deployment performed. Older design/manual setup notes below are historical, not current
instructions to repeat accepted tests.

Current priority (2026-11-19): simplify Student planning UX before more manual testing. Owner
approved a three-step design preview first: request details/reviews loaded -> missing stop
reviews inline on the map/list -> recurring schedule and compatible resources. Prototype ready
for feedback, tested320/736 with no network; no runtime/live/database changes. Keep policy and
resource setup separate from route creation, manage IDs/linking in the app, and preserve explicit
identity/site/evidence and authoritative safety gates. See architecture/student-recurring-planning.md.
Manual record-entry tests below are paused historical checkpoints; no more setup from owner now.

Current owner focus (2026-11-11): resume ESH Student Transportation recurring-planning acceptance.
2026-11-19: recurring draft form open but not saved. All four loading-point dropdowns blank;
register shows only RETESTING point revision1. Inspect exact source-stop option and complete
missing point mappings/reviews without duplicating records or discarding the current draft.
Policy/vehicle/Driver selections remain blank in latest UI. Current order BB,CC,AA,School.
Latest: Student1 home loading-point review saved without error. Complete remaining three stop
reviews as batch setup (two homes plus school), then recurring schedule draft; no repeated
registration/form tests or physical-safety certification inferred from these TEST saves.
Owner clarified all three student reviews saved without error. Student registration acceptance
complete for this test; supersedes CC-unconfirmed note. Next loading-point review, then schedule
setup and explicit canonical mappings. No registration repeats or operational activation.
Owner now considers registration testing sufficient after AA save and BB re-registration. Stop
repeated student-entry checks; next loading-point review. CC review remains unconfirmed and is
still required for any later full three-student plan approval. Preserve all existing records.
Latest owner acceptance: Student1 review changed/saved without error. Next Student2 (booster
seat), then Student3, loading-point reviews and recurring schedule planning. Exact saved Student1
fields/revision not separately supplied; do not recreate it or claim operational approval.
Current layout improvement: new student identity form opens within the selected student's card,
directly beneath Register student N identity. Other editor locations and save contracts unchanged.
Local implementation/three-student browser regression, SQL checks, lint/typecheck and enabled/
default-off builds PASS. Student1 screenshot inspected; stale success cleared on new registration.
Owner release and hosted acceptance pending; no migration or existing record recreation needed.
Latest: owner also reports TEST attendant review saved without error. All three dedicated
resource saves (vehicle/Driver/attendant) reported successful; next canonical student1 identity
for the existing December TEST request, then remaining students/loading points/schedule planning.
2026-11-17: owner reports TEST Driver review saved without error. Local main/origin aref2d0356
(role dropdown fix); hosted deployment SHA not separately inspected. Preserve saved policy,
vehicle and Driver. Next matching TEST attendant, then student/loading-point/schedule acceptance.
This supersedes older release-pending/blocker notes. Student operations remain planning-only.
2026-11-14 blocker: new resource role reverts to Vehicle with actual dropdown interaction.
Reproduced locally; one-line fix scopes policy validation updates to policy forms. Native resource
role and source-stop regression tests added. Saved resource roles remain locked. Browser/SQL
regressions, lint/typecheck and enabled/default-off builds pass; owner release pending. Do not
repeat user setup to work around the unfixed live UI. No database migration needed.
2026-11-12: owner reports dedicated TEST vehicle review saved. Next inspect actual saved policy
qualification names, then add matching dedicated Driver/attendant evidence; no recreation of saved
policy/vehicle. Exact vehicle fields/revision not separately inspected. Student operations closed.
Latest hosted acceptance: simplified policy save returned200 and planning reload200; owner sees
TESTING TODAY revision1 active in Reviewed record register. Full browser hard-reload persistence
also owner-confirmed PASS. Next dedicated-resource/student/loading-point/schedule acceptance. Do not repeat
intake or policy creation. This supersedes older save-failure/release-pending notes below.
Owner verified internal https://school.eshapp.com/admin access as ishmaelkosh@gmail.com with
ESH Education selected; previous auth rejection is not reproduced, underlying resolution unknown.
Next inspect the existing submitted December TEST request and resume qualification-policy save.
No migrations/intake/reprovisioning needed. Student transport remains planning-only.
Hosted policy save failed with generic error, open form and empty register. Local browser/actual
isolated SQL diagnostics pass valid policy data and reproduce poor rejection feedback; blank
required fields produce no network request. Actual hosted cause unconfirmed. Defensive policy-save
guards are now implemented locally: Save disabled until required inputs, dates, key formats/counts
and review confirmation pass; checklist and server errors beside Save. SQL authorization/history
and retry behavior retained. Local tests/builds pass; owner GitHub deployment and hosted acceptance
pending. No database migration or sign-in email change included.
Owner rejected the deployed long formatting checklist. Follow-up asks for ordinary qualification
names and preserves typed text; formatting/internal matching identifiers are handled by the app.
One short message replaces the warning list. Actual browser-to-isolated-migration SQL save,
retry/refresh/reopen/revision passed with owner-style inputs. Server constraints stay intact;
follow-up release and actual hosted acceptance pending. Do not suggest code-like sample names.
New requirement: sign-in email identity/content must clearly denote ESH Student Transportation,
distinguishable from other ESH products. Delivery/template scope review and implementation pending;
do not globally change shared Auth branding. eFare hosting below is a separate historical effort.

Parallel hosting domain selected: efareride.com (Netlify DNS). Use only new-domain records and
isolated app deployment settings; eshapp.com live apps/DNS/backend stay unchanged. Backend
hostname planned api.efareride.com; DNS/HTTPS not yet owner-confirmed configured.
Owner saved backend A record; DNS verified. On 2026-10-27 the owner accepted Vercel for parallel
frontend apps and the OVH VPS for self-managed Supabase. Use separate Vercel projects and
efareride.com hostnames. On 2026-10-28 owner clarified this requires a NEW private GitHub
repository independent of ESH. Source-only copy prepared under .cache/efare-independent-20261028;
owner Git initialization/publication pending. All seven web apps and153 migrations retained;
copy's runtime domain defaults isolated, scheduled jobs disabled for initial setup. Existing
live apps remain unchanged. Backend HTTPS Auth health with apikey200 and protected Studio401
verified. Next: owner copies prepared source to its independent folder, creates private repo,
then separate Vercel deployments/Auth callback configuration and public user/Data API smoke tests.

Owner boundary: VPS-backed ESH is a separate environment with distinct URLs/configuration until
explicitly ready. All live apps, production Vercel settings/DNS and hosted Supabase stay unchanged.
No production cutover or live-data migration authorized by the hosting completion work.

Latest scope correction (2026-10-27): finish the parallel VPS backend hosting path (HTTPS/DNS,
Auth URLs and deliberate app connection/deployment smoke checks). Product journey expansion and
duplicate-stack rehearsal are set aside. Existing GitHub -> Vercel workflow stays intact.
VPS contains synthetic test data; no live user/data migration or production switch completed.
See current session handoff before following older NEXT milestones below.

Current VPS direction (2026-10-27): return to product acceptance on the working stack; set aside
the failed duplicate-stack preparation. Seven app packages require separate acceptance.
Canonical register: [VPS product acceptance](operations/vps-product-acceptance.md). Platform/
Transportation admin workflows passed; Community, Student, Rider/Driver product workflows are
unverified on VPS. Owner correction: finish Transportation's complete journey before Community.
Dependency audit/finish line: [Transportation VPS journey](operations/vps-transportation-journey-test.md).
Use the supported full-wallet funding path first; card/payout certification stays separate.

Recovery rehearsal (2026-10-26): owner verified all153 schema migrations installed on the separate
OVH self-hosted Supabase. Owner verified Platform bootstrap, tenant invitation/confirmation/
acceptance, entitlement, workspace enablement and owner Transportation admin enrollment.
Combined recovery launcher serves Platform3010 and Transportation3014 with captured test
invitations. Owner verified Transportation sign-in/product entry and populated tenant dashboard
with audit history, plus authorized settings save/reload/restore (temporary value cleaned up).
Explicit redirect review, verified backup/restore and wider product acceptance remain pending.
Update2026-10-26: private logical backup and checksum-verified off-server copy completed; isolated
database restore PASS after matching source bootstrap administrator. Full app-stack recovery,
deployment configuration/secrets and storage files now archived with extraction/hash verification
and verified off-server copies. Full-stack startup from these backups and wider product tests
remain pending; no production cutover.
See [VPS recovery rehearsal](development/vps-recovery.md). No production migration/cutover.

Owner decision (2026-10-24): retain local Supabase for development independent of hosted outages.
Standalone PostgreSQL / full Supabase replacement is deferred; no app/backend rewrite authorized.
Preserve existing tenant provisioning, email invitation/acceptance and authorization workflows.

Owner-approved local infrastructure work (2026-10-23): independent ESH Supabase development
stack, project ID `esh-platform`, ports 5442x, separate from the existing FairFare stack on
5432x. Hosted outage work remains paused; no production configuration changes. See
`development/local-supabase.md` and the current session handoff for actual startup/test status.

Owner-approved 2026-10-20: consolidate Student staff experience at /admin (Requests and planning,
Enrollment, Administration) with one sign-in/business selector. Legacy staff URLs redirect;
/school remains customer-only. Local implementation/verification complete; owner release pending.
No schema/auth grants/environment changes. Hosted 401 persists on reverted 519320b and is NOT
claimed fixed; safe operation/status diagnostics are included. See architecture/student-staff-portal.md
and operations/student-staff-portal-manual-test.md. Keep the owner's backup stash and TEST request.

Current Student work (owner GO 2026-10-17): internal route review and recurring planning, locally
implemented and locally verified. Canonical authority/requirements, versioned loading-point review,
district qualification policy, dedicated planning resources, explicit recurring school calendars,
hard capacity/qualification/reservation checks and immutable dated planning manifests. Migration
20261017000100 is owner-confirmed applied after intended-only dry-run; source deployment/manual acceptance remain. Execution and
cross-product sharing stay closed. See architecture/student-recurring-planning.md.
Geographic intake is owner-pushed through 351eca1 and accepted for reported submission, map/reload,
internal view and withdrawal tests; older pending-map descriptions below are superseded.

Student business-model clarification (2026-10-15): client schools/organizations/groups are
customers, analogous to Riders in a separate service, never tenant administrators by default.
Internal business staff administer enrollment and accounts. Parent access remains own-child
tracking only. Owner applied 20261015000200/20261015000300, pushed 6f99ee9 and confirmed Ready.
The request release adds
explicit customer accounts without staff membership and grouped scheduled request intake;
one request can contain three students at separate pickup addresses. No confirmed rides,
route assignment, recurring schedules or student Driver execution yet. See
architecture/student-customer-requests.md for the current slice and release/safety gates.

Current invitation completion: owner-applied 20261015000400 and deployed e2fb5e1 let internal staff create a school with a
NEW email, send verification, and admit the verified recipient to only its customer account.
No manual pre-registration, tenant or staff role is required. Resend/expiry/retry handling is
included. Owner verified customer access and two-student request submission. Maps/geocoding remain
unfinished. Isolation review at architecture/student-isolation-review.md passed 47 existing focused
regressions and both Student SQL checks. Next bounded milestone is real address selection,
server-validated coordinates and multi-stop map preview; actual routes/dispatch remain disabled.

This roadmap tracks delivery order without changing the architectural boundaries in the detailed design
documents. Transportation is the first product domain built on ESH Platform; reusable foundations must
remain independent of transportation-specific workflows.

## Delivered Foundations

Partner-approved Student next slice (2026-10-16): geographic request intake and actual ordered
multi-stop road preview, precise permanent addresses/routable points with unreviewed school loading
instructions, per-student equipment/attendant tags and immutable private request history. Local
implementation locally verified, pending owner migration/deployment; see
`architecture/student-geographic-requests.md`. Legacy text requests stay unverified. Subsequent
architecture is institutional recurring schedule templates -> dated compliance manifests -> gated
Driver/vehicle assignment -> individual boarding/handoff -> restricted own-child parent tracking.
Mapping does not activate approval, optimization, dispatch, payments or Student operations.

Student Transportation is an independent product, not a Rider booking-mode extension.
Architecture assessment and gated implementation sequence are in
`architecture/student-transportation-assessment.md`. Owner-approved first foundation slice is
implemented and owner-deployed at school.eshapp.com (843cbab), with both foundation/enrollment
migrations owner-confirmed applied. See `architecture/student-transportation-foundation.md`;
no student operations or product activation exist.
Guardian authorization/enrollment has a separately gated implementation in the independent
app. Owner-governance correction is prepared in 20261015000100: existing active tenant owners
manage only their organization's enrollment, with reviewer admission remaining separate. This
replaces the superseded manual SQL owner-setup workaround. Correction pending owner rollout.
Guardian authorization/enrollment includes explicitly admitted families, multiple children,
proposed contacts, drafts/submission and explicit reviewer decisions. See
`architecture/student-guardian-enrollment.md`. Geographic requests, routes, handoff and billing
remain future slices.

- Local ESH knowledge assistant prototype: separate localhost tool, allowlisted tracked
  repository evidence, local Ollama keyword/semantic retrieval and cited answers. No production
  data/tools or app runtime changes. See `architecture/local-esh-assistant.md` and
  `operations/local-esh-assistant-manual-test.md`. Transportation audit is retained as the future
  app-development handoff; this tool does not authorize background-location implementation.
  Owner-authorized local tooling follow-up adds model-selected literal search, bounded file reads,
  three fixed diagnostics and validated patch/new-file drafts with visible results. Owner-reviewed
  local preparation includes conflict checks, backups and exact owner-run Git commands. No arbitrary
  shell, Git mutation or production tools. Qwen tools remain local; Gemma retains RAG mode.
  Capability testing exposed wrong-rule drafts and malformed CSS hex colors; draft targeting and
  bounded color-token validation now reject these cases, without changing application styling.

### Reconciled Transportation status (2026-10-14)

Use `architecture/transportation-roadmap-reconciliation.md` for the current verified gap list.
Older "in progress"/"pending" entries below are historical implementation checkpoints, not proof
that a feature is missing. Native push, signed Rider/Driver shells, assigned-participant averages,
fare reconciliation, refunds and automatic payout matching already have implementations.
Owner pushed circle resizing at `403212e` and reports PASS. Polygon coverage and adjustable document
reminders are explicitly deferred. No new runtime feature is authorized by this documentation audit.
The main functional candidate is Driver background/locked-phone location continuity; SMS callbacks
and advanced financial extensions remain separate deferred gaps. Store release and outstanding
financial acceptance are verification/release work, not features to rebuild.

- Saved Admin coverage circles are current local work: a read-only live street map of existing
  tenant center/radius records, individual/all-area selection, active/inactive styling and preserved
  edit controls. No polygon rules, schema, booking/dispatch changes or native rebuild. Geographic
  math, all 17 map unit tests, shared types, scoped lint and coverage UI check pass. Complete mobile/
  desktop screenshots inspected; final Admin/Transportation builds pass. Owner pushed `23cd1e6`
  and confirms Dallas/Philadelphia circles visible, then reports PASS. A local Edit discoverability
  fix now brings the saved radius field into view/focus and names the edited area; browser acceptance
  passes, scoped lint and both production builds pass. Owner follow-up release/manual Edit acceptance
  completed at `543b334`. Visual resizing is now implemented locally: a draggable edge handle,
  dashed unsaved preview, keyboard adjustment and explicit Save/Cancel reuse existing Settings
  authorization and validation. Owner pushed `403212e` and reports PASS.
  No boundary-rule change. See
  `architecture/service-area-coverage-map.md` and `operations/service-area-coverage-map-manual-test.md`.

- Assigned Rider average/count in Driver is owner-pushed at `938e078` and owner-accepted: the existing active-trip Dispatch
  projection supplies a private, tenant/profile-scoped disclosed aggregate beside the Rider photo.
  No offer/preorder/history exposure or approved Rider runtime change. Migration `20261013000400`
  is owner-applied. Minimal actual-dispatch SQL, both label contracts, scoped lint, all 37 Driver
  mobile checks and production build/types pass; complete 414 x 896 screenshots inspected.
  Owner reports pass for the rating display. See `architecture/assigned-rider-rating.md` and
  `operations/assigned-rider-rating-manual-test.md`.

- Assigned Driver average/count in Rider is current local work: the existing owned portal returns
  only the active assignment's disclosed, non-hidden tenant-scoped aggregate. Home/Current trip
  show it beside the photo, with confirmed unrated and unavailable fallbacks. Migration
  `20261013000300` is owner-applied. Minimal actual-portal SQL, label tests, all 39 Rider mobile
  checks, scoped lint and production build/types pass; complete 414 x 896 screenshots inspected.
  Owner pushed `511d0e1` and confirms seeing Driver rating/photo in Rider. See `architecture/assigned-driver-rating.md` and
  `operations/assigned-driver-rating-manual-test.md`.

- Received-rating and review-decision alerts are the current local work: disclosure-aware delayed
  events, requester-only decisions, existing email/device preferences and worker, generic payloads,
  exact owned trip-detail routing and duplicate prevention. Migration `20261013000200` is owner-applied.
  Minimal SQL and 49 notification/routing unit checks pass. All 74 mobile checks pass across full/
  focused runs, scoped lint and Admin/Rider/Driver production builds pass; complete 414 x 896
  screenshots inspected. Owner pushed `3b7a905`; hosted readiness and physical notification
  acceptance is owner-confirmed for both received-rating and review-decision receipt/tap checks.
  See `architecture/rating-update-notifications.md` and
  `operations/rating-update-notifications-manual-test.md`.

- Rating appeals are owner-pushed at `5d1a5c3` with migration `20261013000100` owner-applied:
  received-rating review requests in Rider/Driver,
  Admin Reputation queue, explicit keep/remove decisions and requester-visible explanations.
  Reuses existing appeal tables/RPCs with additive ownership/disclosure/idempotence hardening.
  Minimal SQL isolation/disclosure/idempotence smoke, two parser tests, all 74 browser checks across
  initial/focused runs, types/lint and Rider/Driver/Admin/Transportation builds pass. Owner migration/
  release recorded above. The usability follow-up connects received
  scores and review requests/decisions directly to Rider completed trips and Driver Recent orders,
  without another migration. All 72 mobile checks pass across initial/focused runs, including the
  isolated rerun of an initial tracking exception; its initial cause remains unconfirmed. Scoped
  lint and both production builds pass; complete mobile screenshots inspected. Owner pushed
  `e989965` and reports TEST PASSED for the integrated trip/rating review. See `architecture/rating-appeal-review.md` and
  `operations/rating-appeal-review-manual-test.md`.

- Trusted-contact Share my trip is the current local work: Rider-created/revocable four-hour link,
  minimal active status/fresh shared Driver location, anonymous recipient map, hash-only capability,
  strict assignment/tenant lifecycle and no new SMS/notifications. Nine unit/API tests, minimal SQL
  smoke, all 36 mobile checks across initial/final focused runs, types/lint and Rider/Driver builds
  pass. Owner applied 20261012000100 and pushed 286000b. Owner now reports Share my trip passed.
  See `architecture/trip-share-links.md` and `operations/trip-share-links-manual-test.md`.

- Rider pickup identification refinement groups existing assigned Driver photo/name and vehicle
  description/license plate in Home/Current trip tracking. Prominent plate and missing-data fallbacks;
  existing authorization/photo lifecycle retained. All 33 mobile checks, final focused Home/Current
  and compact-phone check, scoped lint and production build pass. Owner pushed 0297b3c and
  confirmed device acceptance. See
  `architecture/rider-live-trip-tracking.md` and `operations/rider-live-trip-tracking-manual-test.md`.

- Rider/Driver optional rating reminders implemented locally: one reminder ten minutes after a
  newly completed trip, existing independent email/device preferences, exact owned rating links,
  submission cancellation and 24-hour expiry. No backfill, received-score disclosure or SMS.
  Owner applied migration 20261011000200, pushed bed90c9 and confirmed reminder receipt.
  Rider follow-up puts rating directly on completed-trip cards; owner pushed 815f364 and confirmed
  device acceptance. Driver Recent orders inline passenger rating is locally complete: 33 existing
  mobile checks and two final focused rating checks, scoped lint and production build pass.
  Owner pushed Driver 3b971dd and confirmed device acceptance. See
  `architecture/trip-rating-reminders.md` and `operations/trip-rating-reminders-manual-test.md`.

- Driver daily trip distance and time-online totals implemented locally. Owned read-only RPC
  uses company-local day boundaries, trusted completed-trip distance and audited availability
  intervals; missing measurements/history remain unavailable. Earnings definitions and approved
  layout are preserved. Owner applied migration 20261011000100 after an intended-only dry run;
  owner pushed 7ed6a77 and accepted the daily totals on device.
  See `architecture/driver-daily-activity.md` and `operations/driver-daily-activity-manual-test.md`.

- Rider/Driver private unread indicators implemented locally: compact menu/conversation badges,
  exact report links, viewport-based acknowledgement, persisted owned state and version-safe
  clearing independent of alert consent. Owner applied 20261010000700 and pushed b0f3eae;
  DriverShell badge wiring is included in owner-pushed e3b4af4. Hosted Ready/device acceptance pending.
  331 unit/API checks, SQL isolation/version/lifecycle smoke, shared types, scoped lint, both app
  builds and all 62 Rider/Driver mobile checks pass; final focused rerun and complete screenshots checked.
  See architecture/trip-unread-indicators.md and operations/trip-unread-indicators-manual-test.md.

- Rider trip-level receipts implemented locally: finished-trip history details, immutable balanced
  quote itemization, separate card/wallet/refund/review/settlement/dispute activity and local text
  download/share with clipboard fallback. Existing authenticated RLS reads and Stripe receipt
  integration are reused; no migration/native rebuild/new credential. Validation and owner
  rollout checkpoint: `session-handoff.md`; see `architecture/rider-payments-receipts.md`.
  258 unit/API checks, all 30 Rider mobile browser checks, scoped lint and production Rider build
  pass. Owner pushed be42ddf and accepted receipt availability/sharing; physical download remains
  unconfirmed and is not treated as a blocker for the accepted receipt view/share workflow.
  Owner-requested follow-up simplifies screen/share/download to ESH RECEIPT with trip/fare/payment
  essentials, no tenant/reference/provider/internal accounting details. No migration/native rebuild.

- Driver trip support implemented locally: private finished-trip reports in Recent orders,
  Transportation Rider/Driver queue filter, versioned replies and generic response alerts using
  existing independent preferences. Owner applied migration 20261010000600 successfully;
  owner pushed a2bfa9e and accepted report submission, company response and resolution.
  310 unit/API checks, SQL isolation/channel smoke, 30 Driver mobile checks, two Admin review
  checks, all 29 Rider browser regressions, shared types, scoped lint and Driver/Admin/Transportation builds pass.
  No native rebuild or new credentials. See `architecture/driver-trip-support.md` and
  `operations/driver-trip-support-manual-test.md`.

- Support-response alerts implemented locally: generic email/Web/native updates for new Admin
  replies/resolutions, independent existing preferences, case/version deduplication, exact owned
  report routing and delivery-time access checks. Existing minute worker recovers only support
  email/Web events after independent native delivery. 240 unit/API tests, minimal SQL migration
  smoke, shared types, scoped lint, Rider/Admin builds and all 29 Rider mobile browser checks pass.
  Owner applied migration 20261010000500 successfully, pushed e86d669 and accepted support notifications.
  No new credentials/native rebuild. See `architecture/trip-support.md` and its operations manual.

- Trip support/lost-item reporting delivered: completed/cancelled Rider trip history
  Get help; owned text-only reports; tenant-authorized Transportation review, Rider-visible reply
  history and resolution, duplicate-safe submission and versioned reviews. No automatic refunds,
  Driver disclosure. Response alerts are the separate local follow-up above. Owner applied migration 20261010000400 successfully;
  233 unit/API checks, minimal SQL isolation/retry/review smoke, 27 Rider mobile checks, Admin
  mobile review check and Rider/Admin/Transportation production builds pass. Owner
  pushed a64de20 and confirmed submission, Admin reply, Rider response visibility and
  resolution all passed. Privacy/recovery device edge cases remain separate. See `architecture/trip-support.md` and
  `operations/trip-support-manual-test.md`.

- Rider connection-error wording is owner-pushed as 6996fbe. The recurring booking connection
  failure remains undiagnosed; message improvement does not resolve its underlying cause.

- Optional active-trip participant photos implemented locally. Rider sees latest approved Driver
  profile image; assigned Driver sees optional Rider profile image; initials fallback. Private
  owned metadata, 60-second signed links, assignment recheck and audit; never ID/compliance photos,
  offers or notifications. Local unit/SQL/mobile/build checks pass. Owner applied migration
  20261010000200 successfully and pushed 7ddcc76; hosted Ready and device acceptance pending.
  Acceptance found a legacy path incompatibility for Ish Coach's existing approved image. Local
  follow-up 20261010000300 plus signing compatibility and compact 36px avatars pass local checks;
  owner applied migration 20261010000300 and pushed e69f2a4; hosted Ready and photo retest pending.
  Owner subsequently reports Driver image visible but too small; local Rider-only 64px recognition
  refinement passes all 26 Rider mobile checks and scoped lint; owner pushed 01e2a4e.
  Rider Ready confirmation and device recognition-size retest pending.
  Driver dispatch avatar remains 36px; no migration/native rebuild.
  Further owner feedback requests larger Driver portrait: local Rider 88px refinement passes all
  26 mobile checks and scoped lint; owner pushed e14773d, Rider Ready/device retest pending.
  No additional backend/native change.
  Owner accepts 88px size; local crop refinement favors the upper portrait to avoid hiding the
  face. Tall-portrait testing also exposed intrinsic image height overflowing the circle; fixed
  containment in both apps passes all 26 Rider/28 Driver mobile tests and scoped fixture lint.
  Owner release and actual-photo crop retest pending; no upload/migration/native change.
  See `architecture/trip-participant-photos.md` and
  `operations/trip-participant-photos-manual-test.md`.

- Private Rider/assigned-Driver trip messaging implemented locally; owner applied migration
  20261010000100 and pushed application changes as b16276b. Owner reports messaging PASSED:
  text-only, accepted through trip end, owned RPCs, bounded duplicate-safe retries, device alerts
  without message previews, no email/SMS, and conversation deletion at closure/reassignment.
  See `architecture/trip-messages.md` and `operations/trip-messages-manual-test.md`.

- Owner confirms scheduled Rider cancellation/rebooking passed at Ready 65b7ae3. Preorder test offer
  was created 2026-10-09 21:20:00 CDT and accepted 21:21:06 CDT before expiry, per supplied SQL.
  No timing correction needed for that booking; owner requested moving on.

- Scheduled Rider cancellation UI fix implemented locally after owner preorder acceptance found
  its missing Cancel trip action. Owner approved cancel-and-rebook instead of in-place editing;
  existing refunds/wallet restoration, reservation cleanup and fresh booking flow are reused.
  Hosted release/manual acceptance pending; no migration or native rebuild.

- Driver Preorders implemented locally; owner applied migration 20261009000100 after intended-only
  dry run. Owner pushed application changes as a5223dd; hosted Ready/manual acceptance remains
  pending: owned New/Assigned lists,
  actual counts, reserve/release, offline alerts, manager history and eligibility-checked priority
  timed offers with ordinary fallback. Rider active-trip guard remains intact.
  See `architecture/driver-preorders.md` and `operations/driver-preorders-manual-test.md`.

- Independent Rider/Driver email and device preferences implemented locally. Existing choices and
  per-device consent are preserved; email opt-out no longer cancels mobile delivery. Driver adds a
  new-trip-offer email control. Owner applied migration 20261008000200 after an intended-only dry run;
  owner pushed application changes as 01a6546 and confirmed Admin/Rider/Driver Ready plus successful
  email-off/mobile-on workflow acceptance. Transportation deployment confirmation remains separate.
  See `architecture/notification-channel-preferences.md` and
  `operations/notification-channel-preferences-manual-test.md`.

- Rider cleanup owner-pushed as 25aadc9 and manual test accepted: Booking progress text and Android payment return targeted to the Rider
  package, with existing iOS/browser behavior and explicit recovery preserved. Owner also reports
  Rider/Driver network recovery checklist passed; no APK rebuild/migration. Store release remains
  owner-deferred until local stability; owner reports prior USB feature checklist passed.

- Android Driver App Link signer alignment is owner-pushed as d6f5652: public association now trusts the same actual
  Codemagic certificate as Rider, verified from both downloaded APKs. Fixes the discovered signer
  mismatch without auth policy, key rotation or APK rebuild. Owner selected supported links and
  confirms app return works; clean-install automatic routing remains separate acceptance.

- Android Driver session recurrence follow-up: locally prevents successfully consumed launch
  sign-in links from being replayed after WebView reload, using bounded token-free fingerprints.
  Existing encrypted session and server auth rules remain unchanged. Hosted release and device
  acceptance pending; no migration/native build. See `architecture/driver-native-session-recovery.md`.

- Optional Rider pickup sharing implemented locally: explicit consent before pickup, current assigned
  Driver only, foreground GPS, sixty-second freshness cutoff, and audited lifecycle/reassignment
  deletion. Owner applied the private migration on 2026-10-08; hosted Rider/Driver release and
  real-device acceptance remain pending. See
  `architecture/rider-pickup-location-sharing.md` and `operations/rider-pickup-location-sharing-manual-test.md`.

- Rider current-trip tracking polish implemented locally: compact Home status/Track ride, fresh
  pickup/destination ETA, stale/offline fallback, and guarded account/provider refresh results.
  Reuses existing location consent and data boundaries; hosted release/device acceptance pending.
  See `architecture/rider-live-trip-tracking.md` and `operations/rider-live-trip-tracking-manual-test.md`.

- Rider automatic payment app-return default is implemented locally for new app-originated
  checkouts, retaining explicit links as fallback and browser checkout on browser home.
  Owner pushed as 51b1a53 and confirmed automatic app return passed on 2026-10-08.

- Rider one-current-ride guard implemented locally; future scheduled/recurring reservations
  remain allowed. Atomic database enforcement covers booking entry points across provider profiles;
  busy scheduled activations wait without blocking other Riders. Owner applied migration
  20261007000100 on 2026-10-07; application commit/push/deployment and production acceptance pending.
  See `architecture/rider-active-booking-guard.md` and
  `operations/rider-active-booking-manual-test.md` for financial and verification limits.

- Driver pickup/destination navigation is corrected locally: Android uses installed maps rather
  than the embedded SDK missing its APK token; iOS retains Apple Maps. Hosted deployment suffices,
  with no migration or new mobile build. Physical-device acceptance remains pending.

- Rider native payment-return correction is implemented locally: dedicated HTTPS handoff with
  explicit Return to ESH Rider, validated same-origin/custom-scheme callbacks, owned server status,
  cancellation and nested existing-booking recovery. No migration/native build or auth change.
  82 unit/API and 19 mobile browser tests, typecheck, scoped lint and production build pass;
  actual iPhone dismissal remains owner acceptance. See `architecture/rider-payment-return.md`
  and `operations/rider-payment-return-manual-test.md`.
- Native Rider/Driver push is owner-pushed/deployed as b501da0: explicit device consent,
  tenant/account/session-owned private registrations, immutable token generations, independent
  expiring delivery attempts, production APNs and FCM HTTP v1 senders, and validated client builds.
  Owner reports saving Codemagic client variables and Admin-only server credentials. Migration
  `20261006000100_native_push_notifications.sql` is owner-applied after a dry run listing only it.
  Both Android builds are installed; iOS compliance cleared and internal tester groups assigned.
  Production flags are enabled; owner confirms device receipt on iPhone and Android.
  192 unit/API tests and
  43 mobile browser regressions pass; an embedded PostgreSQL minimal-schema check passes.
  Admin is owner-transferred to the existing ESH Platform Admin Pro team. A once-per-minute retry
  cron is owner-deployed as 3e8ff47 with repeated scheduled HTTP 200 invocation confirmed.
  Owner confirms final alert tap routing and sign-out checks passed; notification release accepted.
  Full Supabase verification and fault-injected provider recovery remain separate diagnostics.
  See `architecture/native-push-notifications.md`, `operations/native-push-setup.md`, and
  `operations/native-push-notifications-manual-test.md`.

- Rider Home and Work saved addresses are owner-pushed as `e13935c`: private tenant/Rider persistence,
  permanent server geocoding, existing horizontal shortcuts and progressive Account Add/Edit/Remove.
  Migration `20261005000200_rider_saved_places.sql` is owner-applied after a dry run listing only it;
  Vercel Ready confirmation remains pending. Booking coverage,
  pricing, authentication and native shells are preserved. See `architecture/rider-saved-places.md`
  and `operations/rider-saved-places-manual-test.md`. Disposable SQL/RLS execution and owner
  real-account acceptance remain pending. 57 unit/API and 17 mobile browser tests, type checks,
  scoped lint and Rider production build pass; full mobile screenshots were inspected.

- Rider Account profile editing and optional private photo are implemented locally. Name, optional
  contact phone and notes use the existing tenant-owned profile; verified email remains read-only.
  Photo selection/preview/removal uses private storage and controlled audited RPCs. Migration
  `20261005000100_rider_profile_account.sql` is owner-applied after a dry-run listing only it;
  code is owner-pushed/deployed as `8e05193`. 32 unit/API and 14
  mobile browser tests, Rider production build and shared types pass. Real SQL/RLS and physical
  device acceptance remain pending. Authentication/session duration stays deferred; approved
  map/booking and SMS consent are preserved. See `architecture/rider-profile-account.md` and
  `operations/rider-profile-account-manual-test.md`.

- Rider native follow-up adds missing iOS camera permission descriptions, image-decoding fallback,
  and Android encrypted session storage/foreground recovery. Owner confirms expectations are met
  and E2E passed after enabling rider.eshapp.com in Android supported links. Rider 1.0.2 is installed;
  no migration, session-limit or iOS authentication change.
  See `architecture/rider-native-session-recovery.md`.

- Driver Android session follow-up applies the same recovery pattern in a separate Driver-only
  encrypted vault. Android 1.0.4/code 5 is installed and owner-confirmed working; camera/navigation
  and iOS sign-in are preserved. No migration or session-policy extension. See
  `architecture/driver-native-session-recovery.md`.

- Modular pnpm/Turborepo workspace and shared platform packages.
- Tenant foundation, memberships, roles, capabilities, audit, RLS, and tenant selection.
- Platform tenant provisioning and invitation acceptance.
- Resend invitation delivery and signed delivery webhooks.
- Driver Management V1 with tenant lifecycle, authorization, and audit.
- Driver applications, file submission, draft-profile creation, and onboarding checklists.
- Driver-owned new-applicant entry, verified-email form, private file submission and own review
  status shipped at `a6700ea`; the owner applied migration `20261002000100_driver_applicant_portal.sql`
  and supplied Ready Driver/Transportation Admin deployment listings. Real-account/database
  acceptance is in progress. Deployed tab-return recovery preserves all form inputs and selected files on
  same-user authentication recovery. Existing administrator approval
  and Driver activation/compliance gates remain unchanged. See `architecture/driver-applicant-portal.md`
  and `operations/driver-application-manual-test.md`.
- The Driver application requires insurance as one additional document. The deployed correction
  restores it to the original application evidence Open/Approve/Reject workflow, removing the
  added vehicle-assignment/linking step. Forward migration `20261003000100_application_insurance_review.sql`
  preserves existing files/reviews and is owner-applied and deployed. Existing approval,
  expiration, notification and activation requirements stay authoritative.
- Local Driver ID addition separates Profile photo from Driver ID photo, accepting any ID for
  manual administrator review. Driver intake/status and Admin evidence use the order Profile photo,
  Driver ID photo, Vehicle photo, Vehicle registration document, Vehicle insurance document.
  Migration `20261003000200_driver_id_photo.sql` is owner-applied after a clean dry-run; code awaits
  owner code is pushed at `69ff8ab`. Existing
  approved Drivers are not retroactively gated; existing files and reviews remain intact.
- Local follow-up makes application review include later uploads from its explicitly linked
  driver profile. Owner pushed it as `49a6f87`; original history and shared review state are preserved.
  No migration is needed. Live combined-view acceptance remains pending.
- Driver private own-document previews and separate Take photo inputs are implemented locally.
  Owner confirmed iOS rejection/replacement, live photo capture and successful upload. Android
  1.0.2 opened existing files; follow-up uses explicit native Camera capture with cancellation/
  error handling. Owner confirms Android 1.0.3/code 4 installation and camera/upload work after
  removing the older debug-signed installation. Release signing was retained. iOS is preserved.
  Follow-up adds foreground, Documents-entry, visible polling and manual review-status refresh so
  administrator rejection enables replacement without stale pending status. All 23 mobile browser
  checks, typecheck and scoped lint pass; owner deployment/live acceptance remain pending. No
  migration or new native build is needed for this hosted update.
  Application and current Driver evidence use verified ownership and five-minute private links.
  Driver iOS camera purpose descriptions require a new native build and physical-device acceptance.
  Android capture now uses the MIME type expected by the installed bridge and declares narrow
  camera intent discovery; the Android manifest build passed. Rebuild/test both native shells.
  No migration or Rider product change is included.

## Next Product Domain: Community Platform

Status: **Community foundation, independent applications, safety, services, public entry,
passwordless invitation acceptance, public feed exposure, member profiles, grounded public search,
and Admin-managed starter information are implemented; the mobile-first public Community redesign
is the current rollout**.

December 22 local correction restores the member sign-in entrance at `app.community.eshapp.com`
while preserving the public design at `community.eshapp.com`. It waits for hostname resolution
before member admission, keeps explicit product entry, and retains web/native email-link callback
destinations with one success notice. This is an app-only change; owner deployment and hosted/device
acceptance are pending. See [public entry acceptance](operations/community-public-entry-manual-test.md).

Community is the second product domain built on ESH Platform. It is an independently operated,
tenant-enabled product that reuses platform identity, tenant membership, capabilities, RLS, audit,
maps, storage, and notification delivery without depending on Rider or Driver business identities.

Approved direction:

- operationally independent product applications on shared ESH infrastructure, with
  `admin.eshapp.com` reserved for neutral tenant/product governance;
- a separate Community member application and separately deployed Community Admin application;
- one active operational product session per person, enforced server-side rather than by display;
- a shared content envelope with typed post, announcement, event, alert, help, opportunity,
  resource, and later poll records;
- a dedicated provider/service directory, with promotional feed items linked to listings;
- normal member publishing separated from official publication and mass broadcast authority;
- tenant, Community-area, and group targeting in V1;
- explicit moderation, reporting, verification, announcement submission, and append-only audit;
- chronological/relevance ordering rather than engagement-maximizing ranking; and
- in-app notifications first, with external Community broadcast channels deferred until their
  delivery and operational controls are production-verified.

Reusable product engines may support ESH or approved partner-branded shells. White-labeling changes
the deployment, domain, branding, public configuration, and admission experience; it does not fork
business rules, duplicate privileged infrastructure, or weaken tenant/product authorization. The
Transportation parallel deployment is the reference extraction pattern, with reusable code moving
to a neutral package after production proof.

Implementation order:

1. Community capability/permission catalogs and conservative settings are deployed and passed the
   production authorization-foundation test.
2. Community places, groups, organizations, providers, and private trust evidence are deployed and
   passed the production dark-rollout SQL and UI regression test.
3. Product Workspace separation is deployed in
   `20260823000300_product_workspace_foundation.sql`: shared identity, separate product enrollment,
   separate operational roles, no Rider/Driver coupling, and a one-time Transportation admin
   compatibility backfill. Production validation passed with all 17 Transportation workspaces
   enabled, all 17 Community workspaces disabled, four Transportation admin assignments, and zero
   Community enrollments.
4. The transitional Admin workspace selector, isolated routes, direct-route role gates, and
   owner-controlled enrollment are deployed in commit `22fcafe`; Migration 4 is applied. It proved
   the access boundary but is not the final combined operating experience.
5. ADR 0002 establishes governance-only Admin plus independently deployed product applications.
   Exclusive server-authoritative product sessions and stale-tab denial are deployed in Migration
   `20260823000500_exclusive_product_sessions.sql`. Product-entry stabilization is deployed: only
   enabled and assigned products appear operationally, tenant governance is isolated at
   `/governance`, and inactive direct links return to explicit product entry instead of leaving a
   dead end.
6. Independent `apps/community` member application is deployed with isolated auth, explicit
   product-session entry, chronological feed, and ordinary member posting. Independent
   `apps/transportation` Transportation Admin is implemented with a dedicated deployment/domain,
   isolated product admission, explicit tenant entry, restricted routes, and a same-origin rewrite
   to the existing proven Transportation backend. It duplicates neither privileged handlers nor
   backend secrets. Production deployment/testing passed. Cross-application sign-out stabilization
   reports failures and explicitly returns each product to its own entry state. The independent
   `apps/community-admin` shell is deployed with isolated authentication, explicit
   Community-operator admission, product entry, and restricted routes. Shared tenant governance is
   tenant-first and product-explicit: one selected product controls status, roles, candidates,
   enrollment actions, and current-access lists without mixing products.
7. Core content, typed records, targets, actions, lifecycle, and search indexes are implemented
   and deployed in `20260823000600_community_core_content.sql`; the independent Community app is
   deployed at `community.eshapp.com` with strict product-specific admission.
8. Platform-controlled tenant product entitlement is deployed in
   `20260824000100_platform_product_entitlements.sql`. Existing enabled products are grandfathered;
   new tenants receive no product automatically; Tenant Governance sees only Platform-granted
   products. Product grants remain separate from workspace activation and member enrollment.
9. Comments, reactions, private media, blocks, mutes, reports, and the reasoned/audited Community
   Admin moderation queue are deployed in Community Conversations and Safety V1.
10. The service directory and provider-owned listings are deployed with pending publication,
    owner/moderator boundaries, reason-required review, and audit evidence.
11. Public Community browse, join requests, and visitor feedback are deployed separately from the
    authenticated member surface. Community Admin can review and approve join requests without
    granting access before invitation acceptance.
12. Community invitation context, member-role assignment after acceptance, passwordless email-link
    sign-in for approval and returning members, and approval-email delivery through the shared
    notification outbox are deployed. A production
    regression that approved requests without creating their tenant invitation is repaired in
    `1653133`. The passwordless acceptance follow-up removes the legacy password-form dependency;
    rollout and recovery of the affected approved request are complete.
13. Public Community feed exposure is implemented with anonymous reads limited to published,
    clear, public posts and the public website now renders those updates. Production migration and
    browser verification remain pending.
14. Community member profiles are implemented as tenant-scoped records with member-controlled
    display name, bio, locality, visibility, profile items, and private profile photos. Members can
    add, edit, replace, and remove their own profile data; production migration and browser
    verification remain pending.
15. Remaining Community delivery: submit-for-announcement workflow, broader person-based in-app
    notifications, compatible external delivery controls, lifecycle automation, richer read models
    and discovery, and production pilot gates.

All six web applications now have install metadata, product manifests, responsive viewport
configuration, and product icons as a PWA foundation. Offline data caching and synchronization are
deferred until authenticated tenant-data caching rules are explicitly designed.
The Community member mobile-shell foundation is now configured with Capacitor using app identity
`com.esh.community` and the hosted member app as its runtime; native Android/iOS project generation
and callback wiring remain the next mobile-delivery steps. Community Administration remains web-only.

Architecture: `docs/architecture/community-platform.md`.
Migration plan: `docs/architecture/community-platform-migration-plan.md`.
Product boundary decision: `docs/adr/0002-separate-product-applications-shared-platform.md`.

## Current Milestone: Driver Evidence and Compliance MVP

Status: **implemented and rolled out to production**.

Scope:

- Tenant-scoped evidence metadata and activation requirements.
- Server-mediated private uploads with type and size validation.
- Short-lived signed evidence viewing after tenant authorization.
- Evidence approval, rejection, notes, expiration dates, reviewer attribution, and audit.
- Derived document-compliance status.
- Database enforcement preventing activation before onboarding and evidence approval.

Deferred from this milestone:

- OCR and automatic classification.
- External identity or background-check providers.
- Dispatch eligibility and location.

Scheduled expiration reminders, fleet records, and vehicle-specific compliance were originally
deferred from this milestone and were delivered under the later milestones below.

## Current Stabilization Focus

- Rider home redesign was owner-pushed as `1f0ff5d` and its Rider deployment verified. A local
  follow-up integrates bottom booking with a gradient, interactive upper map, horizontal vehicle
  cards, a floating X and camera padding. Latest home label is Request ride, GPS pickup is in
  the A row, and optional driver notes sit below time/Payment. Service-area selection is automatic
  from verified coordinates with server geocoding and authorized coverage checks; no Trip options
  wrapper remains. Real-account screenshot validation awaits local Rider configuration/sign-in.
  Payment remains the existing Stripe/wallet flow. The design has a live map above a Request ride
  panel. Local refinement reserves an action footer below scrolling fields, handles visual-viewport
  shrink and makes the destination row a prominent search entry. Physical-keyboard validation is pending.
  The home retains destination shortcuts, a left hamburger with donut navigation, a booking sheet,
  and progressively expanded scheduling, vehicle, notes,
  history, and rating controls. Release review passed; the owner performs Git push/deployment.
  Native authentication and payment-return stabilization remains deferred during this UX pass.
  Real map integration now retains search coordinates, uses stored recent-trip coordinates,
  provides session-only Home, and supports foreground consented GPS plus denied-permission
  fallback. Home persistence across sessions/devices remains a separate storage feature.

- Make evidence review operate only on the newest upload for each document type.
- Show the exact driver or vehicle document blocking service availability.
- Verify eligible drivers can move online and offline without weakening database enforcement.
- Add automated browser coverage for the core availability transition.
- Keep test credentials isolated from production and return test drivers offline after verification.

## Next Milestones

1. **Driver Identity and Application Access**
   - Verify applicant email ownership before collecting evidence.
   - Bind applications to authenticated Supabase identities.
   - Add driver account activation and self-service application status.
   - Current delivery: approved applicants can activate the existing identity link and view driver,
     onboarding, and document-compliance status in the Driver app.
   - Current delivery: drivers can see requirement-level evidence status and submit private
     replacements for administrator review.
   - Current delivery: administrator-triggered activation and evidence-status notification outbox,
     Resend delivery, retry controls, and webhook-tracked delivery state.
   - Current delivery: driver-controlled expiration reminders at 30 days, 7 days, and expiration,
     with automatic daily delivery and retry.
   - Current delivery: requirement-driven expiration rules with enforced future dates during review.
   - Remaining: additional delivery channels and tenant-configurable reminder schedules.
2. **Fleet and Vehicle Management**
   - Tenant-scoped vehicle identity and lifecycle.
   - Driver/vehicle assignment history.
   - Current delivery: private vehicle photos, tenant-admin lifecycle controls, one active
     driver/vehicle assignment with preserved history, and assigned-vehicle display in the Driver
     portal.
   - Current delivery: configurable registration, insurance, inspection, and operating-permit
     requirements; assigned-driver uploads; tenant-admin review; derived vehicle compliance; and
     scheduled expiration reminders.
3. **Notification Foundation**
   - Generalize invitation delivery into reusable notification contracts.
   - Current delivery in progress: preference-controlled Rider payment/refund and Driver earnings,
     transfer, and bank-payout lifecycle emails through the durable outbox, with event-driven
     delivery and daily/manual recovery.
   - Current delivery: durable driver notification contracts, templates, retries, history, and
     webhook-tracked delivery.
   - Current delivery: driver expiration-reminder preferences and scheduled compliance reminders.
   - Remaining: additional delivery channels and tenant-configurable reminder schedules.
4. **Realtime and Service Areas**
   - Privacy and consent contracts.
   - Driver availability, service areas, and location exposure policy.
   - Current delivery: driver-controlled online/offline availability, database-enforced driver and
     vehicle compliance eligibility, tenant-admin visibility, and availability audit history.
   - Current delivery: tenant-managed circular service areas, active/inactive lifecycle,
     tenant-wide or selected-driver coverage, preserved assignment history, and available-area
     visibility in the Driver portal.
   - Current delivery: driver choice of one authorized operating area, automatic choice when only
     one area is available, offline-only switching, and area-aware availability visibility.
   - Current delivery: explicit Driver-controlled current-location sharing, circular-boundary
     validation, tenant-dispatch visibility, active-trip Rider exposure, freshness/accuracy status,
     automatic clearing, and no route-history retention.
   - Remaining: polygon boundaries and route-aware presence.
5. **Dispatch and Trip Core**
   - Booking/trip lifecycle, offers, assignments, reassignment, and operational audit.
   - Current delivery: tenant-admin manual booking creation, area-aware eligible-driver offers,
     driver acceptance or decline, reassignment, cancellation, and accepted → arrived →
     in-progress → completed trip execution.
   - Current delivery: 90-second offer deadlines, server-enforced expiration, automatic Driver and
     Admin refresh, live countdowns, new-offer alerts, reassignment recovery, and driver email
     delivery through the notification outbox.
   - Current delivery: verified-email Rider access, tenant-scoped rider profiles, service-area trip
     requests, rider cancellation before trip start, booking history/status, and post-acceptance
     driver and vehicle disclosure.
   - Current delivery: preference-controlled Rider trip emails for booking receipt, continued
     driver search, acceptance, arrival, trip start, completion, and cancellation, using the shared
     durable outbox, retries, delivery history, and Resend webhook tracking.
   - Current delivery: tenant-time-zone scheduled Rider trips, configurable notice/advance,
     dispatch-lead and reminder windows, delayed dispatch activation, upcoming-trip cancellation,
     confirmation/reminder emails, and Admin visibility without advance driver reservation.
   - Current delivery: tenant-controlled automatic matching, deterministic eligible-Driver ranking,
     sequential time-bounded offers, decline/expiration progression, attempt visibility, database-
     native expiration processing, audit, and safe manual fallback.
   - Current delivery: region-aware pickup/destination autocomplete, permanent geocoding with atomic
     Rider booking persistence, embedded Admin/Driver/Rider maps, traffic-aware road routes, live
     Driver markers, distance/ETA, privacy enforcement, and graceful mapping-provider fallback.
   - Current delivery in progress: tenant-selectable guaranteed, metered, or protected-flexible fare
     contracts; immutable Rider disclosure; trusted actual-route reconciliation; capped increases;
     and a separate 250-foot arrival/completion proximity contract.
   - Current delivery in progress: Stripe-hosted Rider checkout, verified payment state, paid-only
     booking finalization, and immutable collection settlement.
   - Current delivery in progress: tenant-local recurring Rider schedules with verified routes,
     individually priced/paid occurrences, one-occurrence and remaining-unpaid-series cancellation,
     Admin visibility, tenant isolation, and duplicate-safe scheduled booking creation.
   - Current delivery in progress: explicit recurring-trip autopay authorization, saved Stripe
     payment-method references, fresh per-occurrence pricing, wallet-first off-session collection,
     bounded retry/manual recovery, Rider alerts, and Admin failure visibility.
   - Current delivery in progress: explicit per-browser Rider and Driver Web Push subscriptions,
     privacy-safe urgent alerts, independent delivery attempts, and expired-endpoint cleanup.
   - Current delivery in progress: FAIR FARE COMPANY LLC operational-SMS consent for ESH Rider is
     separate from phone storage, email authentication, number verification, and delivery; it is
     optional, versioned, auditable, and withdrawable. Verified Rider and Driver transactional SMS
     delivery remains gated behind provider approval and phone verification.
   - Operational blocker: SMS code is deployed, but production verification is waiting for Twilio
     to explain and reactivate a suspended account under billing ticket `#29018616`.
   - Current stabilization: installed Rider and Driver shells now distinguish unavailable native
     push from browser Web Push, and SMS verification provides validated mobile inputs, one-time-code
     autofill, an explicit pending state, and inline provider errors.
   - Native mobile push is implemented and owner-accepted on iPhone and Android; minute recovery
     scheduling is deployed. Remaining: SMS carrier delivery-status/STOP reconciliation, subject
     to provider readiness. Controlled push-provider outage testing remains verification work.
6. **Reputation**
   - Current delivery: tenant-isolated post-trip Rider and Driver ratings, product-
     specific criteria, 30-day submission windows, retaliation-resistant delayed disclosure,
     audited Admin moderation, and portal experiences for both sides.
   - Production manual verification passed across Rider and Driver submission and disclosure.
   - Optional rating reminders and original rating appeals are owner-deployed; the trip-card review
     usability follow-up is locally verified as described
     above. Received-rating/review-decision alerts are in local verification as described above.
     Assigned Driver/Rider aggregate averages are implemented and owner-accepted. Remaining:
     broader public profiles, and any deliberate rating-based
     matching policy.
7. **Money and Ledger**
   - Current delivery: fixed tenant operating currency, integer minor-unit semantics,
     immutable balanced double-entry postings, generic operating accounts, idempotency, tenant RLS,
     audit, and Admin balances/journal visibility.
   - Current delivery: configurable Driver fare share, per-Driver payable accounts,
     immutable completed-trip allocation, ledger-derived Driver wallet, and locked trip history.
   - Current delivery in progress: Rider payment attempts, Stripe collection, prepayment accounting,
     completed-trip receivable settlement, and Admin payment visibility.
   - Current delivery in progress: Stripe Express Driver onboarding, payout readiness, collected-
     earnings availability, signed Connect status updates, and Admin visibility.
   - Current delivery in progress: Driver-initiated, per-trip Stripe transfers with source-payment
     provenance validation, idempotent settlement, and immutable payable clearing.
   - Current delivery in progress: connected-account bank payout lifecycle reconciliation with
     verified Stripe events and Driver/Admin operational status.
   - Current delivery: scalable Admin financial workspace with separated overview, Driver balances,
     Rider payments, bank payouts, filtered journal, pagination, and manual adjustments.
   - Current delivery in progress: full, idempotent Stripe refunds for paid pre-trip cancellations
     with immutable prepayment reversal, Rider/Admin controls, and persistent Rider refund status.
   - Current delivery in progress: Rider payment/refund history with RLS-authorized, server-mediated
     access to Stripe-hosted receipts.
   - Current delivery: Driver date-range earnings statements with pending, collected,
     transferred, and separately reconciled bank-payout totals plus local CSV/print output.
   - Current delivery in progress: automatic Stripe payout-to-transfer reconciliation with verified
     connected-account balance activity, matched/unmatched totals, and Driver/Admin visibility.
   - Current delivery in progress: immutable, reasoned, audited reversals for manual journals while
     preventing ledger-only reversal of system-generated financial lifecycle records.
   - Current delivery in progress: coordinated full refunds for paid completed trips, including
     recoverable Stripe transfer reversal, immutable Driver-earning recovery, and Rider/Admin/Driver
     history that does not rewrite the original trip or journals.
   - Current delivery in progress: signature-verified Stripe dispute lifecycle, idempotent principal
     withdrawal/reinstatement accounting, Rider visibility, and Admin recovery warnings without
     silently clawing back Driver funds.
   - Current delivery in progress: tenant-scoped Rider trip credits, immutable wallet history,
     Admin issuance, automatic split wallet/card checkout, cancellation restoration, and ledger
     settlement without overstating Stripe-funded Driver earnings.
   - Existing full refunds, manual journal reversals, payouts, statements and automatic payout
     reconciliation have implementations. Remaining: scoped production acceptance and deliberate
     extensions such as partial refunds, post-bank-payout recovery and manual-payout allocation.
8. **Pricing and Billing**
   - Current delivery: tenant route-based trip rates, trusted pre-booking Rider quotes,
     15-minute fare locking, shared Rider/Driver/Admin display, pricing snapshots, audit, and
     completed-trip ledger posting.
   - Current delivery: catalog-backed toll pricing with DRPA as the initial westbound passenger
     route authority, effective-dated rates, aliases, source snapshots, and locked quote display.
   - Actual-distance reconciliation and service-type fare adjustments (including fixed discounts)
     are implemented, with catalog tolls and a Google estimate fallback. Remaining: broader toll
     catalog/vehicle rules, taxes, generalized promotions, subscriptions, usage metering and tenant billing.
9. **Optimization**
   - Demand intelligence, performance, levels, loyalty, and incentives.

## Mobile delivery

- Driver map-home polish is owner-pushed at `ba115a1`: approved Rider palette/shared geographic renderer, daily
  authorized earnings/counts, accessible side drawer, existing feature screens and a confirmed
  availability switch. Rider remains approved at owner-pushed `95c8ae2`.
- Driver Preorders/offline receipt settings are implemented locally as documented above. SOS
  remains unsupported. Daily distance and online-duration aggregates now have a local implementation
  pending owner migration/deployment as described above. Driver marks unavailable data;
  it does not invent these behaviors. See `architecture/driver-map-home.md` and
  `operations/driver-map-home-manual-test.md` for boundaries and verification.

- Current delivery in progress: Capacitor Rider and Driver shells load the existing deployed apps
  with separate native identities and secure defaults.
- Current delivery: Rider and Driver Android verified HTTPS App Links return authentication email
  links to the installed `com.esh.rider` and `com.esh.driver` apps, with retained custom-scheme
  fallbacks and Digital Asset Links verification.
- Rider/Driver native projects, signed APK/TestFlight delivery and APNs/FCM integration exist and
  have owner acceptance. Remaining: reviewed background location behavior and public store-release
  gates. Do not infer public store approval from signed internal builds.

## Release Gates for the Current Milestone

- Dry-run and apply only the intended ledger migration.
- Confirm all postings contain at least two entries and balanced minor-unit totals.
- Confirm transactions and entries cannot be updated or deleted.
- Confirm external-key replay is idempotent and mismatched replay is rejected.
- Confirm tenant administrators cannot read or post another tenant's ledger.
- Confirm ledger initialization and posting create tenant audit events.
- Confirm no card, bank, processor secret, or mutable stored balance enters the ledger schema.
