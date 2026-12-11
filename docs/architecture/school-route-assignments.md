# Company-managed school routes

## School planning road-point offsets (2026-12-11)

Company School route map/suggestion previews explicitly opt into planning_preview routing.
Valid returned geometry is no longer discarded solely because a waypoint is over100m from its
geocoded point. Route metadata carries zero-based stopIndex/distanceMeters offsets; the client
validates these and displays the affected stop and approximate distance in current/proposed
comparisons and saved-card maps. Distances round upward for disclosure. Original addresses,
geocoded markers, assignments and saved route details are not rewritten or implicitly approved.
This is a planning estimate, not certification of the provider's road-access point.

Existing reviewed Student routing defaults to its unchanged100m rejection. Invalid/missing waypoint
distances, invalid geometry, and absent provider routes remain errors in both modes. No unlimited
retry, guessed entrance, arbitrary replacement radius, database migration or new credentials.
Overlapping road chunks translate offsets to full-route indices and deduplicate shared boundaries.

## Optional stop-order suggestions (2026-12-09)

Saved routes offer an optional driving-time comparison. The authenticated read-only suggestion
endpoint reuses the staff workspace authorization and requires the exact tenant/route revision.
It reads saved addresses only, checks existing road-point proximity, and uses directed driving
Matrix durations to search precedence-preserving windows of at most12 stops. Overlapping windows
bound work for larger routes without adding a student cap. Every pickup stays before that student's
drop-off. The final complete Directions route must be faster than the current route; otherwise
the current order remains. This heuristic is not a promise of globally optimal routing.

Comparison shows both sequences/estimates and the suggested map. Explicit Use suggested order
updates only editor stops; separate Save route retains existing authorization, audit and concurrency
contracts. Unsaved editor changes disable comparison and invalidate results. No automatic writes,
assignment changes, new SQL, or changes to existing Driver/Rider execution. No unsafe road-snap
bypass. Staff must review arrival deadlines, student needs and capacity; estimates exclude approach,
live traffic and boarding. Existing manual ordering remains available on provider failure.

Owner-approved direction, 2026-11-27. This supersedes district-administration assumptions for
the normal company workflow. School transportation is an additional ESH service using existing
Driver accounts and fleet records. It does not replace ordinary ride-hailing.

## Workflow

Receive the student list, organize recurring morning/return routes, manually select an existing
willing Driver and vehicle, and show the assignment in the existing Driver app. Student counts
and destination schools vary. Three students was an example, never a business limit. Customer-
supplied requirements are recorded as plain operational instructions, not an invented policy.

Assignments persist until staff explicitly changes them. Offline status, opting out of future
school work and missed availability do not release or automatically replace an assignment.
No ride offer, automatic matching, fare, payment or dispatch booking is created by saving it.

## First delivery: recurring assignments

Staff School Routes uses existing admitted Student reviewers; ownership alone is not access to
children's details. Driver access requires their active, verified existing account and exact
assignment. Driver willingness is an explicit preference for new school assignments. Staff select
both resources; no sole-option auto-selection. Legacy intake, maps, reviews and planning drafts
are retained. No district policy, canonical review registry or loading-point attestation is needed
to create this route.

A route stores students with stable per-route IDs, individual home/school addresses and optional
requirements, a manually ordered pickup/drop-off list, direction, time zone, date range, weekdays,
and daily start/end times. Morning and return are separate templates; copying a route provides
the starting list for its return. Operational instructions are scoped to the assigned company
and Driver. There is no student Auth account or parent access implied.

Address entry reuses the existing Student AddressPicker and authenticated /api/geography
autocomplete. School Routes enables automatic350ms suggestions for each home/school input,
mouse/keyboard selection, stale-request cancellation and retry without clearing entered text.
Internal searches require current verified same-tenant reviewer access rather than customer
membership. Customer intake retains its existing Search button and optional loading instructions.
Selecting a suggestion fills the original field and persists through the existing route save;
it is not a stop approval or trusted coordinate claim. No new provider, secret or database change.

Saved route maps open directly within their own card, with local loading/error/retry feedback.
Read-only previews do not use the route-save status or change saved students/assignments. Requests
abort on unmount/revision change, malformed geometry is rejected before rendering, and missing
configuration is explicit. Server diagnostics identify an unresolved stop by position or a lookup/
directions outage using fixed messages, never raw provider errors or child information. Actual
hosted provider failures still require their response evidence; fixture rendering is not that proof.

Assignment navigation (2026-12-09): each saved card has an explicit Assign Driver and vehicle
action which reopens the existing editor and focuses/scrolls Assignment status into view after
render. Edit route focuses/scrolls Route name; New/return copy do the same for their draft.
Repeated clicks create a fresh focus request even if the same editor is already open. Both
actions retain saved assignment state; neither auto-selects resources, assigns, saves or invokes
a mutation. Existing explicit save/revision/tenant/willingness guards are unchanged. This is a
local usability correction, not a map-failure fix or a new dispatch/assignment architecture.

Company preview accepts medium-confidence interpolated ADDRESS positions, consistent with ordinary
booking street-match confidence, and displays the affected stop numbers as estimated. It retains
actual provider coordinates/accuracy and proximity/road checks; it does not approve a loading point
or assert the house number was exactly matched. Approximate/locality/low-confidence results remain
rejected. Existing precise customer-intake geocoding is unchanged. This explicit preview-only mode
corrects the finder accepting a result that the older strict preview then rejected. A read-only
provider check of the owner's four supplied addresses produced road geometry with one estimated
stop; it is not production endpoint/authenticated or physical-site acceptance.

Save is explicit and persistent. Immutable route revisions capture actor/time and the complete
assignment snapshot. Optimistic revision checking prevents overwriting another staff edit;
client-generated route IDs make unchanged network retries duplicate-safe. Tenant audit contains
only route/revision/resource IDs and counts, never student names/addresses/instructions.

The first delivery is **assignment preparation**, not daily execution: no boarding, completion,
live school tracking, automated daily generation, parent disclosure or emergency booking is
claimed. Assignment display does not certify capacity, school-contract eligibility, physical
stop safety, or conflict-free availability against ordinary ride-hailing. These must be handled
before operational release. Do not present an assignment as transport already performed.

## Next: daily execution

Create dated trips from templates with immutable assignment snapshots. Add per-student pickup,
absence and drop-off events, route progress, actual vehicle capacity and cross-service reservation
checks, then authorized live tracking. Changing a template must not rewrite historic daily trips.
Reuse existing navigation/location/notification infrastructure only after checking its scope;
ordinary two-person booking privacy and payment assumptions cannot simply be reused for children.

Emergency automatic ride-hailing is an explicit future staff action linked to affected daily
student assignments, preventing duplicate transport. Never automatically move children into the
ordinary offer pool or assume every ordinary Driver is eligible for that service.

## Original Driver app connection audit (2026-12-05)

Owner requested Driver-first research after both assignment dropdowns were empty. Verified source:

1. Driver page uses its existing isolated authenticated client, activates the approved applicant,
   then reads my_driver_portal_summary and my_assigned_vehicle_compliance. Identity chain is
   auth.users -> person_profiles.auth_user_id -> driver_profiles.person_id. It does not create a
   separate school Driver. Summary/current_driver_profile_id use the existing linked profile,
   ordered by creation time when several exist; copying a profile into a school tenant is not a
   safe way to connect the existing app.
2. Vehicle comes through driver_vehicle_assignments with ended_at null -> vehicles. ESH Admin
   writes that original relationship. School route assignment must not overwrite ordinary fleet
   assignment just to display its chosen vehicle; the School Routes card reads its explicit vehicle.
3. school_route_workspace reads these SAME driver_profiles/vehicles, but filters to route tenant,
   active linked Driver and active vehicle. Willingness is displayed, not a read filter. Route save
   checks the same company; composite foreign keys also prohibit cross-company resource IDs.
4. Both company records use public.tenants, not different tenant structures. Owner production
   inventory confirms Yahooemail owns the existing fleet while Education has zero fleet and one
   school route. This explains the empty lists under current filters; it does not establish a
   defect in tenant isolation or require a resource-provider connection. Dedicated Education
   resources remain a valid option. No cross-company fleet sharing is implemented by this model.

## Reconciled tenant setup; restructuring on hold (2026-12-05)

Update2026-12-06: owner completed the existing Education enablement path and supplied its
populated Transportation administration dashboard. Platform grant/management capabilities,
workspace activation, administrator enrollment and new-password product sign-in passed; exact
steps are in session-handoff.md. Inventory figures below are PRE-ENABLEMENT evidence. Education
still has no known fleet; same software does not share Yahooemail resources. Fleet onboarding and
school assignment remain unaccepted. The earlier authentication blocker is no longer current;
no runtime/migration/deployment change was required. Restructuring remains on hold.

The earlier one-operator ownership-transition proposal was premature. It is not an accepted
implementation plan. Owner explicitly asked to retain an open mind about distinct Education
Drivers/vehicles. No tenant merge, fleet/route transfer or new cross-tenant authority is authorized.

Owner-provided production inventory and configuration establish:

- Yahooemail:10 Drivers,4 active,1 active/account-linked and verified,0 willing school Drivers;
  1 active vehicle,1 current fleet pair,0 non-archived school routes.
- Education: active tenant,1 current membership,1 non-archived school route,0 Drivers,
  applications or vehicles; driver.management/vehicle.management/app.driver/app.rider disabled;
  no entitlement rows and Transportation workspace disabled. Student pilot program is enabled.
- Audit records show separate provisioning/invitation acceptance: Yahooemail July14, Education
  Oct15. Yahooemail's Transportation access was backfilled Aug23; Education's Student program/
  access was configured Oct15. Events supplied do not prove individual current grants or actors.

The original 20260823000300 migration seeded new tenants with disabled workspaces and backfilled
Transportation access for existing eligible members. 20260824000100 grandfathered enabled product
entitlements. Neither mechanism grants one tenant access to another tenant's fleet. Student pilot
program/reviewer admission is separate from general Transportation workspace authorization.

Existing management path verified in source: Platform administrator grants Transportation and
enables driver.management/vehicle.management for Education at /platform; authorized Education
owner/platform administrator enables its Transportation workspace and enrolls the intended
administrator at /governance; that enrolled administrator explicitly enters Education through
transportation.eshapp.com. Fleet management also checks tenant_owner/admin and the corresponding
management capability. Existing Driver applications, reviews and Vehicles UI can then be used.
No production enablement or full Education onboarding acceptance is claimed by this source review.

Enable drivers toggles driver.management, not app.driver. Necessity of app.driver for the actual
Driver school-route path remains unestablished; do not enable speculative flags or promise
same-person multi-tenant Driver selection. Existing helpers select a linked Driver profile rather
than offering a general tenant switcher. A distinct fleet is different from cloning an existing
linked Driver as a workaround. Review the actual intended identities before any onboarding test.

School assignment checks active status/account verification and willingness; it does not call
driver_compliance_satisfied or vehicle_compliance_satisfied for current document approval. The
inventory did not measure compliance. This existing limitation must not be conflated with the
cause of empty lists or used to invent new district policies. Operational execution remains closed.

Current checkpoint is successful owner-executed enablement, with this update documentation-only.
Preserve both tenants, fleet, saved school route/history and ordinary applications. See session-handoff.md for
exact tenant IDs, production evidence, source release and the one-step-at-a-time resume boundary.
