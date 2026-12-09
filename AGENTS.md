# Authentication

- Return managed OAuth to the public `/auth` page and navigate only after session hydration; protected return routes can redirect before login completes.
- Verify popup sign-in with `auth.getUser()` and surface errors; returned OAuth tokens alone do not prove session establishment.
- Do not let an initial session read overwrite a newer auth event; login and logout events are authoritative for current UI state.

- Guest access is a local demo, not anonymous authentication; keep its progress and wishlist in separate browser storage and never sync them to account scores or badges.
- Require an account for private catalog creation, scanning, AI calls, and authoritative badges; preserve existing server authorization rather than granting anonymous writes.