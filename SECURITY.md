# Security

Please report vulnerabilities privately through GitHub's
"Report a vulnerability" button on this repository rather than in a public issue.

## How the app protects data

- **No secrets in the client.** Gemini and USDA keys live only in Supabase Edge
  Function secrets. The client only holds the Supabase URL and anon key, which
  are public by design.
- **Row-level security** on every user table: a signed-in user can read and
  write only their own rows. `supabase/tests/rls.test.js` checks this against
  the real migration.
- **Passwordless sign-in** with 6-digit email codes (Supabase Auth, PKCE).
- **Server-side validation and limits**: database check constraints, request
  size caps and per-user daily AI limits.
- **Data rights**: users can export everything, withdraw health-data consent
  (which deletes those fields) and delete their account (cascades all rows).
- **CI** runs lint, tests, a type check of the edge functions and a gitleaks
  secret scan on every push.
