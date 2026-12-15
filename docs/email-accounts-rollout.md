# First-party web email accounts

Off by default, including GitHub Pages. Merging the code does not enable accounts. After approval, set the repository Actions variable `BUTINO_EMAIL_AUTH_ENABLED` to `true` and run the Pages deployment. To disable accounts, remove the variable or set it to `false`, then rerun the deployment.

- Enable the Email provider and require email confirmation in the Butino Supabase project. Use a minimum 12-character password in the provider settings as well as the UI.
- In **Auth → Emails → SMTP Settings**, configure a verified sender and SMTP credentials. Leave the Supabase defaults only for project-team testing. Disable click tracking on confirmation and recovery emails. Never store SMTP credentials in the repository or in browser code.
- Set the site URL to `https://mustafamirzasimsek.github.io/focusflow/`. Add only `https://mustafamirzasimsek.github.io/focusflow/profile` as the account callback (no wildcard). Use the normal Supabase confirmation and recovery links. The flow uses PKCE; testers must open the link in the same browser they used to start it. No Google provider is required.
- The first-party browser build accepts the exact Butino Supabase URL, an `sb_publishable_` key, and `EXPO_PUBLIC_BUTINO_EMAIL_AUTH=true`. The production deployment workflow passes the public client configuration only. Never supply an admin/secret/legacy service key.
- Verify: guest task survives reload, confirmation is required, the confirmation email arrives, sign-in works, sign-out works, recovery link updates only the intended account, and two different accounts only see their own cloud profiles. User tasks and focus records stay in browser storage and are not uploaded. Shared browser profiles still share browser-local records.
- Keep the [web account privacy notice](web-account-privacy.md) accurate.

Do not treat mocked tests or an SMTP provider configuration check as validation of the real account flows.
