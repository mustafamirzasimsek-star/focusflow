import type { AppLanguage } from '../i18n/core';
import { MIN_NEW_PASSWORD_LENGTH } from './passwordPolicy.ts';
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
 * Supabase Auth hata mesajlarını kullanıcı dostu Türkçe mesajlara çevirir; sağlayıcının ham mesajı kullanıcıya gösterilmez.
 */
export function translateAuthErrorTr(message: string, lang: AppLanguage = 'tr', status?: number): string {
  const lower = message.toLowerCase();
  if (status === 429 || lower.includes('rate limit') || lower.includes('too many requests')) {
    return lang === 'en'
      ? 'Too many attempts. Please wait a moment and try again.'
      : 'Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar dene.';
  }
  if (lower.includes('different from the old password') || lower.includes('different from the previous password')) {
    return lang === 'en' ? 'Choose a password different from your old one.' : 'Eski şifrenden farklı bir şifre seç.';
  }

  if (lang === 'en') {
    if (lower.includes('invalid login credentials')) {
      return 'Incorrect email address or password.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Your email is not verified yet. Please check your inbox.';
    }
    if (lower.includes('user already registered') || lower.includes('already been registered')) {
      return 'An account is already registered with this email.';
    }
    if (lower.includes('password should be at least')) {
      return `Choose a password with at least ${MIN_NEW_PASSWORD_LENGTH} characters.`;
    }
    if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
      return 'Please enter a valid email address.';
    }
    if (lower.includes('network') || lower.includes('fetch')) {
      return 'Could not reach the server. Check your internet connection.';
    }
    return 'Something went wrong. Please try again.';
  }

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
    return `En az ${MIN_NEW_PASSWORD_LENGTH} karakterli bir şifre seç.`;
  }
  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return 'Geçerli bir e-posta adresi gir.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.';
  }

  return 'İşlem tamamlanamadı. Lütfen tekrar dene.';
}
