# Community public entry manual test

## Public/member entrance correction

Use existing designated TEST memberships; do not create another join request or invitation just to
verify routing. The correction requires an app deployment, with no database migration or new
environment variables. Owner deployment and actual Auth redirect configuration remain separate
from the local fixture. Preserve the existing native custom-scheme allowlist.

1. Signed out, open `https://community.eshapp.com`. Confirm the existing public design, updates,
   services, membership request and feedback remain available. No member sign-in form appears there.
2. Choose **Sign in**. Confirm `https://app.community.eshapp.com` shows **Member sign in** and a
   link back to public browsing/requesting membership, without duplicate public forms or empty feed.
3. With an existing TEST member, request one email link. Confirm one success notice appears.
   Open the newest link once in the same browser. Confirm the callback returns to the member origin
   and offers only the account's authorized Communities. Confirm no product is entered automatically.
4. Choose **Enter Community**. Confirm the existing member workspace loads. Sign out and confirm
   the member sign-in form returns and private content disappears. Use isolated fixtures for
   deliberate unrelated-product, revoked-entry, provider-failure and expired-link cases.
5. Check public and member entrances at 320px, 414px and desktop widths, including keyboard access.
6. On installed Android/iOS shells, separately verify that the hosted member entrance appears and
   the existing custom-scheme link returns to that shell. Record platform/build and outcome; a web
   test or simulated Capacitor bridge does not establish physical-device callback success.

Record the deployed commit and PASS / FAIL / NOT RUN. No post, notification broadcast, membership
change, or product enrollment is needed for this acceptance. Restore any test settings if changed.

Local automated checks:

```sh
# From apps/community:
node ../../node_modules/vitest/vitest.mjs run src/lib
# From the repository root:
node tooling/scripts/community-entry-browser-check.cjs
node node_modules/typescript/bin/tsc --noEmit -p apps/community/tsconfig.json
```

The browser harness copies source to an ignored `.cache/community-entry-check-*` snapshot without
populated environment files, builds with synthetic configuration, and refuses an occupied port 3037.
All browser requests to the two product hosts are served by its own localhost server; Auth/data
responses are intercepted fixtures and other outbound traffic is blocked. It stops its own server
and browser afterward. The snapshot remains as an ignored build artifact. These checks cannot prove
deployed DNS, Auth settings, provider mail, database authorization, or installed-device behavior.

## Existing public intake acceptance

This broader intake test creates records and is not required for the entrance correction above.

1. Enable public Community for a dedicated test tenant only.
2. Browse the public Community entry while signed out; confirm no posting, commenting, reacting, RSVP, or provider-contact action is available.
3. Submit a join request with email, name, locality, and reason. Confirm one pending private request is created and duplicate pending requests are rejected.
4. Submit public feedback with each supported category and optional contact email. Confirm it does not appear in the feed or create a membership.
5. Approve a join request from Community Administration and confirm the Community invitation flow;
   access must not be granted before invitation acceptance. Confirm no Transportation enrollment is created.
6. Confirm Transportation roles, memberships, and sessions are unchanged. Restore the test tenant settings afterward.
