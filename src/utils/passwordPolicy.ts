/** Keep this in sync with the Butino Supabase Email provider. */
export const MIN_NEW_PASSWORD_LENGTH = 8;

/** This rule applies only when choosing a new password; never trim a password. */
export function hasMinimumNewPasswordLength(password: string): boolean {
  return Array.from(password).length >= MIN_NEW_PASSWORD_LENGTH;
}
