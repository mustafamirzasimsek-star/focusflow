# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `2.x` (`main`) | Yes |

## Reporting a Vulnerability

Please **do not** open a public GitHub Issue for security vulnerabilities.

Instead, report vulnerabilities privately through GitHub's **Security Advisories** tab:
- Go to the repository's **Security** tab -> **Advisories** -> **Report a vulnerability** (Private Vulnerability Reporting).

Please include:
- A clear description of the issue and potential impact.
- Steps to reproduce or a minimal proof of concept.
- Any affected files, routes, or database policies.

## Security model

- The GitHub Pages app supports guest use. Tasks, countdowns and focus history stay on the device. Signing in does not upload them.
- Account-enabled builds use Supabase Auth. Only the project URL and a publishable key belong in public Expo config. Service-role/secret keys, SMTP passwords and database connection strings never belong there.
- Database access is scoped to the signed-in owner using PostgreSQL Row Level Security and explicit grants in `supabase/schema.sql`. The JS client uses structured Supabase queries instead of concatenating user input into SQL.
- The current web client persists its session in browser storage and uses PKCE for email recovery. HTTP-only refresh-token storage requires a server-backed session architecture; this static build does not claim it.
- CI and the GitHub Pages build scan Git history for credential patterns before publishing. The scanner is pinned and verified, and matching values are not printed in public logs. If a scan fails, inspect it privately and rotate real credentials.
- The production export restricts script and connection origins and suppresses outgoing referrers. HTML policy cannot set HTTP-only protections such as `frame-ancestors`. GitHub Pages manages response headers.
- This app has no user-upload endpoint or LLM endpoint. Managed authentication limits are enforced by Supabase, not by a client-side counter. Exact live limits, redirect allowlists, and provider settings must be checked separately.

The [release security checklist](docs/release-security.md) separates local build checks from live settings.
