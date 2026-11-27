const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Standart UUIDv4 üretir (tarayıcı/Expo crypto.randomUUID veya güvenli matematiksel yedek).
 */
export function generateUuid(): string {
  const gCrypto = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (gCrypto && typeof gCrypto.randomUUID === 'function') {
    return gCrypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

/**
 * Eski yerel kimlikleri (örn. 'starter-1') bulut UUID sütunuyla uyumlu deterministik UUID'ye çevirir.
 */
export function ensureUuid(id: string): string {
  if (isValidUuid(id)) return id;

  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < id.length; i++) {
    const ch = id.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = ((h2 >>> 0) & 0xffff).toString(16).padStart(4, '0');
  const part3 = (0x4000 | ((h1 >>> 16) & 0x0fff)).toString(16).padStart(4, '0');
  const part4 = (0x8000 | ((h2 >>> 16) & 0x3fff)).toString(16).padStart(4, '0');
  const part5 = ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0') + 'b170';

  return `${part1}-${part2}-${part3}-${part4}-${part5}`;
}
