# Company-managed school routes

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
