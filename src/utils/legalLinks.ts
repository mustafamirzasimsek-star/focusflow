import { Linking } from 'react-native';

/** KVKK aydınlatma metni / privacy notice. Kept in the repo so every version stays reviewable. */
export const PRIVACY_NOTICE_URL =
  'https://github.com/mustafamirzasimsek/focusflow/blob/main/docs/aydinlatma-metni.md';

export function openPrivacyNotice(): void {
  void Linking.openURL(PRIVACY_NOTICE_URL).catch(() => undefined);
}

/**
 * Native apps have no in-app recovery screen yet; the web profile page sends the reset
 * email and lets the user pick a new password for the same account.
 */
export const WEB_PASSWORD_RESET_URL = 'https://mustafamirzasimsek.github.io/focusflow/profile';

export function openWebPasswordReset(): void {
  void Linking.openURL(WEB_PASSWORD_RESET_URL).catch(() => undefined);
}
