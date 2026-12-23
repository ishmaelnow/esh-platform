# Community public entry

Community discovery is browse-only for visitors at `community.eshapp.com`; authenticated member
operations use `app.community.eshapp.com`. Join requests and public feedback are separate, private
records; neither creates a post, reaction, comment, provider listing, or Transportation membership.
Join requests are accepted only for tenants whose Community workspace is publicly enabled.
Administrative approval creates an invitation; acceptance establishes the intended Community access.

## Public and member entrances

The public host retains its existing design, search, updates, membership-request and feedback forms.
Its **Sign in** link opens the member host. The member host presents email-link sign-in and a link
back to public browsing/requesting membership, without duplicating the public forms or empty feed.
Local and preview hosts retain the member entrance for development. Host selection controls the
entrance only; it never grants product access.

The page waits for browser hostname resolution before starting member admission or native callback
listeners. Public browsing does not run `my_workspace_access`, even when that origin has a cached
Auth session. Member admission retains isolated `esh-community-auth` storage and the existing
server-returned workspace access check. Unrelated product access is rejected and the local Community
session is cleared. Admitted members explicitly choose **Enter Community**, which calls
`enter_my_product_session`; database roles, enrollment, entitlement and operational-session checks
remain authoritative. This correction changes no RPC, migration, grant or RLS policy.

Email-link requests keep `shouldCreateUser: false`. Web links return to the requesting origin's
`/auth/callback`; installed shells retain `com.esh.community://auth/callback`. The destination
selection is shared with unit tests. Confirmation appears once as a success notice; provider failures
leave the form available for retry. Native platform detection and operating-system link handling
still require physical-device acceptance; browser simulation is not proof of installed-app delivery.

The December 22 correction is local until owner release. See
[acceptance](../operations/community-public-entry-manual-test.md) and
[current checkpoint](../../HANDOFF.md) for verification and deployment status.
