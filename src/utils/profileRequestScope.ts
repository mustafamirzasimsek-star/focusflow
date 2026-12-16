/** Tokens belong to an account visit, not merely a user ID (A→B→A is a new visit). */
export function createProfileRequestScope() {
  let owner: string | null = null;
  let visit = 0;
  let latestRead = 0;
  return {
    setOwner(next: string | null) {
      if (owner === next) return false;
      owner = next;
      visit++;
      latestRead++;
      return true;
    },
    begin(id: string, read: boolean) {
      if (id !== owner) return null;
      const epoch = visit;
      const sequence = read ? ++latestRead : latestRead;
      return () => epoch === visit && (!read || sequence === latestRead);
    },
    invalidateReads() { latestRead++; },
    dispose() { owner = null; visit++; latestRead++; },
  };
}
