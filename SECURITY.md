# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.x` (`main`) | Yes |

## Reporting a Vulnerability

Please **do not** open a public GitHub Issue for security vulnerabilities.

Instead, report vulnerabilities privately through GitHub's **Security Advisories** tab:
- Go to the repository's **Security** tab -> **Advisories** -> **Report a vulnerability** (Private Vulnerability Reporting).

Please include:
- A clear description of the issue and potential impact.
- Steps to reproduce or a minimal proof of concept.
- Any affected files, routes, or database policies.

## Security Model Notes

- The web demo keeps tasks and focus records in browser storage. Optional email accounts use a separate Supabase project with a public browser key and per-user access policies. See [web account privacy](docs/web-account-privacy.md).
- Self-hosted Supabase deployments rely on `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` only, backed by strict PostgreSQL Row Level Security (`auth.uid() = user_id` / `id`) defined in `supabase/schema.sql`.
- Never place Supabase `service_role` keys in client code or `EXPO_PUBLIC_*` variables.
