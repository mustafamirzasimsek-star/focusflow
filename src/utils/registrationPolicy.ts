// UI gate only. Supabase Auth must independently enforce its signup policy.
// Enable only for a deployment whose operator explicitly allows public registration.
export const NEW_ACCOUNT_REGISTRATION_ENABLED = process.env.EXPO_PUBLIC_BUTINO_SIGNUPS_ENABLED === 'true';

export const REGISTRATION_PAUSED_TITLE = {
  tr: 'Yeni hesap kaydı şu anda kapalı.',
  en: 'New account registration is currently closed.',
} as const;
export const REGISTRATION_PAUSED_DETAIL = {
  tr: 'Butino’yu telefonda veya web’de misafir olarak kullanmaya devam edebilirsin.',
  en: 'You can still use Butino as a guest on your phone or on the web.',
} as const;
