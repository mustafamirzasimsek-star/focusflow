import { Linking } from 'react-native';

/** KVKK aydınlatma metni / privacy notice. Kept in the repo so every version stays reviewable. */
export const PRIVACY_NOTICE_URL =
  'https://github.com/mustafamirzasimsek/focusflow/blob/main/docs/aydinlatma-metni.md';

export function openPrivacyNotice(): void {
  void Linking.openURL(PRIVACY_NOTICE_URL).catch(() => undefined);
}
