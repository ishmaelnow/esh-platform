# Student internal review and recurring planning

2026-11-27 owner direction supersedes this as the normal company workflow. The company receives
students and manually assigns school routes to existing willing ESH Drivers and fleet vehicles.
Use [company-managed school routes](school-route-assignments.md). This document describes the
retained legacy planning pilot, not prerequisites for the new School routes section. Existing
reviews/drafts are preserved; no activation or execution is implied by the new assignment work.

Status: guided flow and school-specific policies implemented/tested locally; owner confirmed
application of the policy migration after intended-only dry-run. Application deployment and hosted
acceptance remain pending. Original planning migration is also already applied.
Owner GO on 2026-10-17 after accepting geographic
intake and partner constraints. Owner confirmed intended-only dry-run and successful application of
20261017000100_student_recurring_planning.sql on 2026-10-17. Do not reapply.
No operational activation, ordinary dispatch/resource mutation, native, payment or parent access.

## School-owned policy rules (2026-11-24)

Owner clarified that the problem was fixed requirements, not merely screen layout. New policies
use policyVersion2 in the existing immutable policy JSON/RPC contract. This is a bounded policy
model, not an arbitrary executable rule language or a statement of legal requirements.

| School setting | Behavior |
| --- | --- |
| Driver and attendant qualifications | Require only selected qualification lists. Empty reviewed categories impose no extra qualification; attendant lists apply only when an attendant is assigned. |
| Equipment qualifications | Require only the school's selected Driver/attendant training for each equipment type actually used. Empty lists mean reviewed no additional training, not missing equipment permission. |
| Minimum route attendants | School may require0–20 total attendants. Effective demand is the greater of this minimum and the number of students needing distinct dedicated attendants. Reserve seats for all attendants. |
| Loading procedure | Optional school procedure shown beside the stop reviews; each actual point still requires its own site verification. |
| Review coverage | Whole-term validity, or validity for each included service date. Default remains whole term. |

Per-service-date mode checks the next upcoming included school day when saving/previewing/
approving the plan, using the schedule's school time zone, weekdays and closures. Every generated
included manifest date independently rechecks all linked student/point/policy/resource reviews
and required credentials. An uncovered date rejects the transaction, including any earlier dates
in the same batch. Approval remains planning-only and is not permission to execute future service.
Renewed evidence creates a new immutable version; revise/re-preview/reapprove the schedule to bind
it explicitly. Old schedules never silently substitute new evidence or bypass revoked reviews.

Legacy policies lack policyVersion2 and keep their original mandatory base/equipment checks and
whole-term coverage. Revising one keeps legacy behavior unless the reviewer explicitly selects
school-specific rules and confirms the review. New settings and policy revision are retained in
approval/daily-manifest snapshots. Older clients cannot strip settings from an existing v2 policy
by saving it without its versioned rules.

Universal guards remain access/tenant isolation, audit/version integrity, real vehicle capacity,
required student equipment/accommodations, valid evidence for the applicable service date and
reservation conflicts. Existing bounded request sizes, payload limits and supported accommodation
types remain technical product limits, not assumed district rules. Custom ratios, new equipment
types and arbitrary district-specific automation require separate deliberate model extensions.

Migration20261122000100_student_school_policy_rules.sql replaces policy save/snapshot/manifest
logic and adds a private date-scoped snapshot helper. No existing rows are rewritten, no RLS or
operational grants change, public RPC signatures/client JSON types remain compatible. The private
helper has no PUBLIC/anon/authenticated/service_role execution grant. Owner must apply this one
migration before deploying the new UI. No environment or Auth changes.

The older whole-term/mandatory-key descriptions below apply to legacy policies unless explicitly
superseded by this section. See the new policy acceptance section in the manual-test document.

## Guided planning workflow (local implementation, 2026-11-21)

Owner paused manual acceptance because creating a route required assembling too many individual
records and dropdown mappings. Simplicity is now an explicit product requirement. Owner GO
authorized implementing the three-stage preview. Local implementation reuses the existing RPCs;
no operational activation accompanies this change. The subsequent school-policy enhancement
above adds one migration; the guided-layout work itself required none.

Entry: staff /admin -> Requests and planning -> Open route planning -> Source geographic request.
Selecting a submitted geographic request opens Plan this request. Use three stages:

1. **Review request.** Load intake students, pickup addresses and requested accommodations.
   Surface applicable saved student reviews and explicitly confirm their association with this
   request. Do not silently bind by name. Ambiguous/missing matches are resolved inside the
   student's card; new review captures real authority/requirements/seating decisions in place.
2. **Review stops.** Load every pickup plus destination automatically into the map/stop list.
   Reuse only exact source-request/stop-bound, current reviewed point versions. Display missing
   reviews as actions on their actual stop, not empty dropdowns or a separate record register.
   Prefill address/coordinates/requested instructions; human still verifies the actual loading
   location and supporting review reference. Coordinates alone never establish physical safety.
3. **Schedule and resources.** Show recurring dates/times/days and the school time zone/calendar.
   Suggest the sole same-school policy covering the term, sole capacity-compatible vehicle and
   sole qualified Driver covering the term. Suggest attendants only when the eligible count equals
   dedicated demand. Suggestions do not claim reservation availability or operational eligibility.
   Staff may change/clear choices. Drafts may omit resources; authoritative qualification/capacity/
   reservation/road-time checks remain required for approval. Save selects the resulting draft
   for the existing reviewed-road preview and planning approval below.

Policies belong in school setup; qualifications/evidence belong in maintained resource records.
Creating each route should reuse those reviews, not require repeating setup. The UI manages
internal loading-point/schedule references, linked record versions and prefilled action-derived
creation reasons. A NEW student still needs the school's actual student reference and real
authority evidence; this identity information is not replaced with a generated matching code.
Material revisions/revocations still require their proper reason and immutable history.
Dates, identity/authority, site approval and qualifications remain explicit accountable decisions;
do not manufacture approval evidence, make resources operational, or treat suggestions as grants.

Implementation must preserve authorization/RLS/audit, actor-bound road proof, current-version
checks, idempotency and source withdrawal. Reuse existing records and RPCs where their contracts
fit. Existing draft save requires complete student/point bindings, so partial/incomplete draft
persistence is not currently promised. Any partial-save persistence or extra mapping contract
needs deliberate schema/API design and review; browser storage must not become a child-data cache.

The live deployment remains unchanged until the owner releases this version. The earlier
conversation prototype is illustrative. Local browser acceptance uses intercepted synthetic
records, including saved-review reuse and a missing-stop save/retry. It does not establish which
live stop RETESTING belongs to or certify live resource compatibility. Step 2 reuses the existing
saved-request map preview, labelled proposed/unreviewed; the authoritative reviewed road proof
is still generated after draft save, not inferred from the intake map.

Identity confirmations bind exact saved revisions; changing selection clears confirmation and
revised/revoked records invalidate it. Duplicate canonical identities cannot satisfy two children.
Loading-point matching requires exact customer/request/source stop, with ambiguity resolved in
place. Missing review editors are siblings of the schedule form, never nested forms. Inline saves
reuse the existing mutation guard/idempotency key, reload records, and link only the returned ID
and revision. Errors preserve input and appear beside Save. A full refresh/source change clears
unsaved choices. Back navigation retains schedule fields in memory. No child data cache added.

School setup and advanced reviews retains policy/resource creation and the existing explicit
record/schedule editors. Reviewed records, revision history, road proof, approval and immutable
daily-manifest actions remain available. No legal/site attestation is filled automatically.

## Internal review boundary

Existing explicit Student reviewers may write planning records; admitted internal enrollment staff
may inspect them. Customers, parents, unrelated tenants and organization owners without reviewer/
staff admission cannot read this planning data. Verified active identity/membership, active tenant
and enabled pilot remain required. No new role assignment or operational product lease is created.
The /clients internal view opens a separate planning workspace on explicit action. Customer intake
and its approved labels remain unchanged. All state remains in memory except authorized DB records;
identity/tenant changes unmount and clear the workspace, and failed/revoked refresh clears its data.

The foundation/enrollment records remain intact. New canonical planning student identities are
customer-school-scoped administrative identities, not globally deduplicated children, Auth users,
verified legal guardians or parent tracking grants. A reviewer records a stable school reference,
name, school authority evidence reference, effective dates, seating and reviewed requirements.
Each request entry must be explicitly matched to a canonical identity; names are never silently
matched. Intake requirements cannot be silently dropped. Empty requirements require explicit review;
no diagnoses/IEP files or medical notes are collected. Correct an erroneous intake via withdrawal/
new submission. Occupied wheelchair and passenger-seat/restraint use must be resolved explicitly.

Register student N identity opens the new identity editor directly below that student's button
inside the request student's card. Only one editor is mounted. Its existing request/index key
keeps prefilled names/requirements separate, and changing student/request clears the unsaved
editor as before. Cancel and successful save close the inline editor. Existing canonical record
revisions remain in the reviewed-register workflow; they are not silently matched to an intake
child by name. Other policy/resource/loading-point/schedule editor locations are unchanged.

## Versioned loading points and resources

Planning entities have immutable identity/reference/customer/kind and append-only numbered versions.
Each version records state, actor, DB time, reason and a normalized private snapshot. Direct writes
are denied, including service_role, except private geography proof storage. RLS limits reads to
internal tenant staff. Triggers reject updates/deletes/truncation of review history and manifests;
the database owner remains an administrative trust boundary, not external WORM/tamper-evident storage.
Generic tenant audit contains IDs, kind, revision and counts, never child data, evidence text or stops.

Loading points bind to a verified source-request stop. Reviewers record exact coordinates, label,
curb/driveway-loop/designated-zone type, instructions, site/district review reference and effective
dates. A coordinate change produces a new review version. A move beyond a 0.005-degree envelope on
either axis requires a newly verified address request. This is a product guard, not a district rule.
The initial geocoded point is never an automatic site approval. A human reviewer attests to applicable
site requirements; software does not certify physical safety.

Dedicated planning resources are distinct vehicle, Driver and attendant records with stable unique
business references, reviewed evidence references and effective dates. Vehicle counts describe one
specific reviewed configuration: passenger seats excluding the Driver/wheelchair positions,
wheelchair positions, booster/car seats, lift and reviewed securement. Reviewers must not double-count
convertible spaces. Human resources carry reviewed credential keys, evidence references and valid
dates. These are manual evidence-review records, not automatic document/provider verification or
existing Driver account grants. A resource's role cannot be changed into another role.

The reviewed policy is bound to its customer school, preventing another school's policy being
selected or applied to this request. Dedicated physical resources remain business-scoped.
The policy names actual district/contract credential keys, including equipment-specific
Driver/attendant requirements for lift, booster and car-seat routes. No jurisdictional clearance names,
ratios or legal conclusions are built in. Policy and resource evidence must cover the whole template
term. If they expire midway, renew/review and create a new schedule version or split the term; do not
approve a future known eligibility gap. One distinct qualified attendant is reserved per student
requesting a dedicated attendant. Sharing an attendant between children requires a separate policy
model and is not silently inferred.

## Recurring templates and hard locks

### Defensive qualification-policy entry

The policy editor disables Save reviewed revision until the required references, reason,
real ordered effective dates, base Driver/attendant key lists and policy-review confirmation
are complete. Every supplied base/equipment key must match the existing SQL credential format:
2–64 lowercase letters/numbers/underscores, starting with a letter, at most20 keys per list.
The UI asks for ordinary qualification names, not credential keys. Text stays as typed while
editing; users do not enter invented code-like examples. The app generates the existing internal
matching identifiers for validation/submission: quotes/backticks removed, case/accents normalized,
word separators converted to underscores, numeric/single-letter names given an internal prefix.
Resource qualification entry uses the same mapping so independently reviewed evidence matches
policy requirements. Saved identifiers display as readable names on reopening only when that
display round-trips to the exact existing identifier; legacy identifiers are never changed merely
by editing a review. Unrelated references, reasons and evidence are not normalized. Nothing is
truncated and normalization grants no qualification or approval. Optional equipment
lists remain optional when saving a policy; route
approval still requires the qualifications matching its actual requirements.

One short accessible message beside Save explains the next unmet check and updates as inputs
change; repeated format warnings and long validation lists do not push Save down the page.
Submit rechecks the same validation, including programmatic submissions. Existing immutable
references are used when revising a record whose reference input is disabled. Server/network
feedback also appears beside Save, preserving the draft and existing same-key retry behavior.
Client checks improve entry feedback; SQL remains authoritative for identity, tenant access,
review state, uniqueness, dates, immutable versions and all planning/approval constraints.
No grants, schema, mutation payload, Auth configuration or transport activation change is needed.

Live input validation updates are scoped to the policy editor. Other record kinds must not
update policy validation state during native input events: an unrelated synchronous rerender
can restore a controlled resource-role/source-stop select's old value before its change event
commits. Browser regression uses real dropdown click/keyboard interaction, including a fresh
resource opened from a saved Vehicle review; saved resource roles remain immutable.

Each versioned template binds one geographic customer request to every canonical student and every
reviewed loading-point version, an explicit stop order, direction, school IANA time zone, term dates,
ISO weekdays, same-day first-pickup/final-drop-off window, resource buffer and reasoned calendar
closures. Morning/inbound and afternoon/outbound use separate templates. Inbound visits homes before
the shared destination; outbound starts at that destination then visits the selected home order.
No automatic geographic clustering, multi-school consolidation or stop optimization is introduced.
The reviewer explicitly confirms the school calendar; no holidays are guessed or imported.

Drafts can omit resource selection. Planning approval requires a fresh actor-bound server proof of
actual road geometry for that exact draft and reviewed-point sequence. A changed/revoked referenced
review invalidates approval/generation until revised. Road time must fit the window; reviewer must
also allow boarding/loading time. The existing car driving preview is not bus/accessibility routing,
future traffic prediction or district road permission. Existing Student server-only secret and public
Mapbox config are reused; no new credential/callback is needed.

The server checks resource roles, full-term validity, base and equipment-specific Driver/attendant
credentials, lift, securement and actual configured seats/restraints. Segment snapshots show students
on board increasing inbound/decreasing outbound. Wheelchair positions are separate from passenger
seats; attendants consume seats and reserve the entire window. Insufficient capacity/equipment or
missing/expiring qualifications blocks planning approval and generation. UI filters incompatible
choices but SQL is authoritative. Self-approval of one's own customer request remains prohibited.

Planning approval is **not transport release**. Every approved template and dated manifest explicitly
remains operationallyReady=false; manifest states are only planned/cancelled, with no execution API.
Dedicated-resource declarations are reviewer attestations. Their references do not prove exclusivity
against ordinary products, another tenant, another business system or aliases of the same person.
Resources shared with ordinary Transportation must not be registered for this slice. Cross-product/
cross-tenant physical-resource identity, conflict prevention, active Driver/vehicle integration and
execution eligibility are required before service. No ordinary Driver/vehicle is automatically reused.

## Daily manifests, reservations and history

An explicit action generates at most 14 calendar dates per transaction, bounded to template term,
weekdays and closure exceptions. No automatic background materializer or notification producer is
installed. Repeat generation is duplicate-safe; existing identical outputs remain unchanged.
Per-actor keys recover unchanged retries and reject changed payload reuse. Revision expectations
reject stale saves. Tenant advisory locks serialize revisions/reservations, with program/access
rechecks; real concurrent deployed-session certification is still separate from minimal SQL tests.

Each dated revision contains its template version, approved student/loading-point/policy/resource
snapshots, segment requirements, reserved absolute window, actor/time/reason and explicit planning
state. Reviewed reference links have tenant-bound foreign keys. Driver, vehicle and attendant windows
cannot overlap other active Student planning reservations in the tenant. Canonical students cannot
overlap manifests either. Buffers are explicitly chosen; deadhead travel is not automatically inferred.
Ambiguous/nonexistent local DST windows and past generation are rejected rather than guessed.

New template approvals do not rewrite previous daily snapshots. Explicit generation revises dates
under the new version and releases/replaces their reservations transactionally. Calendar changes
cancel previously planned excluded dates when that range is regenerated; older revisions remain.
Daily cancellation appends a revision and releases reservations. Generic generation of the same
template cannot resurrect a cancelled day; restoration requires a new reviewed template version.
Customer source withdrawal cancels its schedules and future/current-date planning manifests and
releases future reservations; historical records remain. No refund, dispatch or notification occurs.

Internal history includes latest review records (200), recent manifest revisions (100), review
revision history (100 per entity) and date-specific manifest history (100 revisions). These bounds
are disclosed. Pagination/export and external district audit archival are later work before scale.
Immutable snapshots describe planned/approved data; actual boarding/handoff events do not exist yet.
Do not present planning snapshots as proof that transportation happened.

## Remaining gates

Actual Driver execution, qualified-person account binding, per-child boarding/no-show/handoff,
unresolved-child completion block, incidents, actual-device offline/background location and parent
projection/notifications remain later work. No operational activation until these and resource-sharing
guards are ready. Privacy/authority, retention/deletion and incident-preservation procedures remain
prerequisites for real child data. Expired geography proof cleanup retains the earlier opportunistic
actor cleanup plus an owner retention-maintenance requirement; expiry alone is not deletion.

## Local verification checkpoint

94 Student/map and existing booking/checkout/Driver/workspace unit/API checks pass. Both actual
Student SQL harnesses pass, including source/geography regressions, tenant/customer/role denial,
explicit identity/authority/requirements, school-policy binding, effective dates, missing/expiring
and equipment-specific credentials, capacity/attendant seats, three-student inbound/outbound
segments, stale point versions, duplicate-safe revisions, source withdrawal, manifest immutability,
reservations/conflicts, calendar changes and DST gap/fold/actual-window duration rejection.
These use minimal legacy fixtures, not full deployed schema or true concurrent sessions.

Enabled local planning, customer and enrollment browser checks pass: reviewer forms, unchanged-key
retry, compatibility controls, provider recovery, approval failure preservation, manifest/cancellation
history, revoked clearing and 320/414/desktop layout. Full mobile screenshots and visible action
footer inspected under ignored tmp/student-planning-evidence. Student enabled build/lint/types and
shared maps/Supabase checks pass with existing build warnings. Default-off production output was
restored; all 21 closed-shell screen/viewport checks and scoped diff checks pass.
No live provider/child/resource mutation, Git mutation, deployment
or production DB command performed by Codex. Owner manual acceptance remains the next release gate.
