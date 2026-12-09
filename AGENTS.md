# Authentication

- Return managed OAuth to the public `/auth` page and navigate only after session hydration; protected return routes can redirect before login completes.
- Verify popup sign-in with `auth.getUser()` and surface errors; returned OAuth tokens alone do not prove session establishment.
- Do not let an initial session read overwrite a newer auth event; login and logout events are authoritative for current UI state.