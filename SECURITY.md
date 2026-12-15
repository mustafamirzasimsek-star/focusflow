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
- The public Pages build uses only the Supabase publishable client key. Never place Supabase service-role keys, secret keys, SMTP credentials, or verification links in the repository or browser bundle.
- Email confirmation is required and web recovery uses PKCE and an exact HTTPS redirect. Test redirects must be exact, owner-only, and removed when testing ends. See the [release checklist](docs/email-accounts-rollout.md).
- Browser-local tasks and focus records are not separated by Butino account. On shared devices, sign out and use a separate browser profile or clear this site's local data.
