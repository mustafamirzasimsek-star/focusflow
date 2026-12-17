import { NEW_ACCOUNT_REGISTRATION_ENABLED, REGISTRATION_PAUSED_TITLE } from '@/utils/registrationPolicy';
import { hasMinimumNewPasswordLength, MIN_NEW_PASSWORD_LENGTH } from '@/utils/passwordPolicy';
import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translateText } from '@/i18n/core';
import { clearCapturedRecoveryUserId, emailWebAccounts, emailWebRedirect, isSupabaseConfigured, readCapturedRecoveryUserId, supabase } from '@/lib/supabase';
import { useAppTheme } from '@/theme/ThemeContext';
import type { AvatarPresetId, UserProfile } from '@/types/auth';
import { translateAuthErrorTr } from '@/utils/syncHelpers';
import { createProfileRequestScope } from '@/utils/profileRequestScope';
import { isMissingDeleteAccountFunction } from '@/utils/accountDeletion';

interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
  passwordWasUpdated?: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  profileLoading: boolean;
  recoveringPassword: boolean;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  finishPasswordReset: (password: string) => Promise<AuthActionResult>;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string, displayName: string) => Promise<AuthActionResult>;
  signOut: () => Promise<boolean>;
  deleteAccount: () => Promise<AuthActionResult>;
  updateProfile: (patch: {
    display_name?: string | null;
    username?: string | null;
    avatar_preset?: AvatarPresetId;
    bio?: string | null;
    daily_goal_sessions?: number;
  }) => Promise<AuthActionResult>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useAppTheme();
  const lang = settings.language;
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [profileLoading, setProfileLoading] = useState(false);
  const [recoveryUserId, setRecoveryUserId] = useState<string | null>(readCapturedRecoveryUserId);
  const userId = session?.user?.id ?? null;

  const [profileScope] = useState(createProfileRequestScope);
  const applySession = useCallback((next: Session | null) => {
    if (profileScope.setOwner(next?.user?.id ?? null)) {
      setProfile(null);
      setProfileLoading(false);
    }
    setSession(next);
  }, [profileScope]);

  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const stillCurrent = profileScope.begin(userId, true);
    if (!stillCurrent) return;
    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_preset, bio, daily_goal_sessions, created_at, updated_at')
        .eq('id', userId)
        .maybeSingle();

      if (!stillCurrent()) return;
      if (!error && data?.id === userId) {
        setProfile(data as UserProfile);
      } else if (!error && !data) {
        const fallback: UserProfile = {
          id: userId,
          username: null,
          display_name: null,
          avatar_preset: 'crystal',
          bio: null,
          daily_goal_sessions: 4,
        };
        const { data: inserted } = await supabase
          .from('profiles')
          .upsert(fallback)
          .select('id, username, display_name, avatar_preset, bio, daily_goal_sessions, created_at, updated_at')
          .single();
        if (stillCurrent() && inserted?.id === userId) {
          setProfile(inserted as UserProfile);
        }
      }
    } catch {
      // Ağ hatasında mevcut profil durumunu koru
    } finally {
      if (stillCurrent()) setProfileLoading(false);
    }
  }, [profileScope]);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;

    let active = true;
    let receivedAuthEvent = false;
    client.auth.getSession().then(({ data }) => {
      if (!active || receivedAuthEvent) return;
      const recoveredId = readCapturedRecoveryUserId();
      setRecoveryUserId(recoveredId && recoveredId === data.session?.user.id ? recoveredId : null);
      applySession(data.session ?? null);
      setAuthLoading(false);
      if (data.session?.user?.id) {
        void loadProfile(data.session.user.id);
      }
    });

    const { data: listener } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      receivedAuthEvent = true;
      if (emailWebAccounts && event === 'PASSWORD_RECOVERY') {
        setRecoveryUserId(nextSession?.user?.id ?? null);
      } else if (event === 'SIGNED_OUT') {
        clearCapturedRecoveryUserId();
        setRecoveryUserId(null);
      } else if (nextSession) {
        const recoveredId = readCapturedRecoveryUserId();
        setRecoveryUserId(recoveredId && recoveredId === nextSession.user.id ? recoveredId : null);
      }
      applySession(nextSession ?? null);
      setAuthLoading(false);
      if (nextSession?.user?.id) {
        queueMicrotask(() => { if (active) void loadProfile(nextSession.user.id); });
      }
    });

    return () => {
      active = false;
      profileScope.dispose();
      listener.subscription.unsubscribe();
    };
  }, [applySession, loadProfile, profileScope]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          error: translateText(
            lang,
            'Supabase ortam değişkenleri yapılandırılmamış.',
            'Supabase environment variables are not configured.'
          ),
        };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        return { ok: false, error: translateAuthErrorTr(error.message, lang, error.status) };
      }
      return { ok: true };
    },
    [lang]
  );

  const signUp = useCallback(
    async (email: string, password: string, displayName: string): Promise<AuthActionResult> => {
      if (!NEW_ACCOUNT_REGISTRATION_ENABLED) {
        return { ok: false, error: translateText(lang, REGISTRATION_PAUSED_TITLE.tr, REGISTRATION_PAUSED_TITLE.en) };
      }
      if (!supabase) {
        return {
          ok: false,
          error: translateText(
            lang,
            'Supabase ortam değişkenleri yapılandırılmamış.',
            'Supabase environment variables are not configured.'
          ),
        };
      }
      if (!hasMinimumNewPasswordLength(password)) {
        return { ok: false, error: translateText(lang, `Şifre en az ${MIN_NEW_PASSWORD_LENGTH} karakter olmalı.`, `Password must be at least ${MIN_NEW_PASSWORD_LENGTH} characters.`) };
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          ...(emailWebAccounts ? { emailRedirectTo: emailWebRedirect } : {}),
          data: {
            display_name: displayName.trim(),
          },
        },
      });
      if (error) {
        return { ok: false, error: translateAuthErrorTr(error.message, lang, error.status) };
      }
      if (data.user && !data.session) {
        return { ok: true, needsEmailConfirmation: true };
      }
      return { ok: true };
    },
    [lang]
  );

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!emailWebAccounts || !supabase) return { ok: false };
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: emailWebRedirect });
      // Do not disclose which addresses are registered.
      if (error?.status === 429) return { ok: false, error: translateAuthErrorTr('', lang, 429) };
      if (error && (error.status ?? 0) >= 500) {
        return { ok: false, error: translateText(lang, 'Şu anda e-posta gönderilemiyor. Daha sonra tekrar dene.', 'Cannot send email right now. Try again later.') };
      }
      return { ok: true };
    } catch {
      return { ok: false, error: translateText(lang, 'Bağlantıyı kontrol et ve tekrar dene.', 'Check your connection and try again.') };
    }
  }, [lang]);

  const finishPasswordReset = useCallback(async (password: string): Promise<AuthActionResult> => {
    if (!emailWebAccounts || !supabase || !userId || recoveryUserId !== userId || !hasMinimumNewPasswordLength(password)) {
      return { ok: false };
    }
    const client = supabase;
    let passwordWasUpdated = false;
    const loginNotVerified = translateText(lang,
      'Şifre yenilendi ama giriş doğrulanamadı. Yeni şifrenle giriş ekranından tekrar dene.',
      'Your password was updated, but sign-in could not be verified. Try signing in with the new password.');
    try {
      const { data } = await client.auth.getSession();
      const account = data.session?.user;
      if (!account?.email || account.id !== recoveryUserId) return { ok: false };
      const { error } = await client.auth.updateUser({ password });
      if (error) return { ok: false, error: translateAuthErrorTr(error.message, lang, error.status) };

      // Do not label recovery successful until the actual new password signs in.
      // Retire the one-time recovery session before creating a regular session.
      passwordWasUpdated = true;
      clearCapturedRecoveryUserId();
      setRecoveryUserId(null);
      await client.auth.signOut({ scope: 'local' });
      const verification = await client.auth.signInWithPassword({ email: account.email, password });
      if (verification.error || verification.data.session?.user.id !== account.id) {
        return { ok: false, passwordWasUpdated, error: loginNotVerified };
      }
      return { ok: true, passwordWasUpdated };
    } catch {
      return { ok: false, passwordWasUpdated, ...(passwordWasUpdated ? { error: loginNotVerified } : {}) };
    }
  }, [lang, recoveryUserId, userId]);

  const signOut = useCallback(async () => {
    if (!supabase) return false;
    const sameVisit = userId ? profileScope.begin(userId, false) : null;
    try {
      const { error } = await supabase.auth.signOut(emailWebAccounts ? { scope: 'local' } : undefined);
      if (error) {
        // Some revocation failures still clear the browser's session.
        const current = await supabase.auth.getSession();
        if (current.error || current.data.session) return false;
      }
      if (sameVisit?.()) {
        clearCapturedRecoveryUserId();
        setRecoveryUserId(null);
        applySession(null);
      }
      return true;
    } catch {
      return false;
    }
  }, [applySession, profileScope, userId]);

  // Deletes the signed-in account on the server (profile and any account rows
  // cascade from auth.users). Data kept on this device is never touched here.
  const deleteAccount = useCallback(async (): Promise<AuthActionResult> => {
    const sameVisit = userId ? profileScope.begin(userId, false) : null;
    if (!supabase || !userId || !sameVisit) {
      return { ok: false, error: translateText(lang, 'Oturum açık değil.', 'You are not signed in.') };
    }
    const failed = translateText(lang,
      'Hesap silinemedi. Bağlantını kontrol edip tekrar dene.',
      'Could not delete the account. Check your connection and try again.');
    try {
      const { error } = await supabase.rpc('delete_own_account');
      if (error) {
        if (isMissingDeleteAccountFunction(error)) {
          return {
            ok: false,
            error: translateText(
              lang,
              'Hesap silme bu sunucuda henüz etkin değil. Hesabın ve kayıtların değişmedi. Silme talebini Ayarlar’daki Aydınlatma Metni’nde yazan iletişim yolundan gönderebilirsin.',
              'Account deletion is not enabled on this server yet. Your account and records are unchanged. You can request deletion through the contact route in the Privacy Notice in Settings.'
            ),
          };
        }
        return { ok: false, error: failed };
      }
    } catch {
      return { ok: false, error: failed };
    }
    // The account no longer exists, so retire this device's session even if
    // the server can no longer revoke it.
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // The local session is cleared below either way.
    }
    if (sameVisit()) {
      clearCapturedRecoveryUserId();
      setRecoveryUserId(null);
      applySession(null);
    }
    return { ok: true };
  }, [applySession, lang, profileScope, userId]);

  const updateProfile = useCallback(
    async (patch: {
      display_name?: string | null;
      username?: string | null;
      avatar_preset?: AvatarPresetId;
      bio?: string | null;
      daily_goal_sessions?: number;
    }): Promise<AuthActionResult> => {
      const stillCurrent = userId && profileScope.begin(userId, false);
      if (!userId || !supabase || !stillCurrent) {
        return {
          ok: false,
          error: translateText(lang, 'Oturum açık değil.', 'You are not signed in.'),
        };
      }

      const { data, error } = await supabase
        .from('profiles')
        .upsert({
          id: userId,
          ...patch,
          updated_at: new Date().toISOString(),
        })
        .select('id, username, display_name, avatar_preset, bio, daily_goal_sessions, created_at, updated_at')
        .single();

      if (error) {
        if (error.message.toLowerCase().includes('duplicate') || error.code === '23505') {
          return {
            ok: false,
            error: translateText(
              lang,
              'Bu kullanıcı adı başka bir kullanıcı tarafından alınmış.',
              'This username is already taken.'
            ),
          };
        }
        return { ok: false, error: translateText(lang, 'Profil kaydedilemedi. Lütfen tekrar dene.', 'Could not save your profile. Please try again.') };
      }

      if (stillCurrent() && data?.id === userId) {
        profileScope.invalidateReads();
        setProfileLoading(false);
        setProfile(data as UserProfile);
      }
      return { ok: true };
    },
    [userId, lang, profileScope]
  );

  const refreshProfile = useCallback(async () => {
    if (userId) {
      await loadProfile(userId);
    }
  }, [userId, loadProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile: profile?.id === userId ? profile : null,
      authLoading,
      profileLoading,
      recoveringPassword: !!userId && recoveryUserId === userId,
      requestPasswordReset,
      finishPasswordReset,
      signIn,
      signUp,
      signOut,
      deleteAccount,
      updateProfile,
      refreshProfile,
    }),
    [
      session,
      profile,
      authLoading,
      profileLoading,
      recoveryUserId,
      userId,
      requestPasswordReset,
      finishPasswordReset,
      signIn,
      signUp,
      signOut,
      deleteAccount,
      updateProfile,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
