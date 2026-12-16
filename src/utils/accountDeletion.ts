/**
 * True when the server has no `delete_own_account` function yet.
 * PostgREST answers PGRST202 for an unknown RPC; Postgres answers 42883.
 */
export function isMissingDeleteAccountFunction(error: { code?: string | null } | null | undefined): boolean {
  const code = error?.code ?? '';
  return code === 'PGRST202' || code === '42883';
}
