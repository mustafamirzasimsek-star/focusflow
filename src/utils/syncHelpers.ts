import type { TodoItem } from '../types/todo';

/**
 * Yerel cihazdaki görevlerle buluttaki görevleri çakışmasız birleştirir.
 * Bulut kayıtları önceliklidir; yalnızca cihazda bulunan görevler buluta yüklenmek üzere döner.
 */
export function mergeLocalAndRemoteTodos(
  localTodos: TodoItem[],
  remoteTodos: TodoItem[],
  normalizeId: (id: string) => string = (id) => id
): { merged: TodoItem[]; toUpload: TodoItem[] } {
  const remoteMap = new Map<string, TodoItem>();
  for (const remote of remoteTodos) {
    remoteMap.set(remote.id, remote);
  }

  const toUpload: TodoItem[] = [];
  for (const local of localTodos) {
    const normalizedId = normalizeId(local.id);
    if (!remoteMap.has(normalizedId)) {
      const normalizedItem: TodoItem = { ...local, id: normalizedId };
      remoteMap.set(normalizedId, normalizedItem);
      toUpload.push(normalizedItem);
    }
  }

  return {
    merged: Array.from(remoteMap.values()),
    toUpload,
  };
}

/**
 * Supabase Auth hata mesajlarını kullanıcı dostu Türkçe mesajlara çevirir.
 */
export function translateAuthErrorTr(message: string): string {
  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'E-posta adresi veya şifre hatalı.';
  }
  if (lower.includes('email not confirmed')) {
    return 'E-posta adresin henüz doğrulanmamış. Gelen kutunu kontrol et.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'Bu e-posta adresiyle zaten bir hesap kayıtlı.';
  }
  if (lower.includes('password should be at least')) {
    return 'Şifren en az 6 karakter olmalıdır.';
  }
  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return 'Geçerli bir e-posta adresi gir.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar dene.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.';
  }

  return message;
}
