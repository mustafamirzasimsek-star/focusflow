import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { AvatarPresetId, UserProfile } from '@/types/auth';
import { translateAuthErrorTr } from '@/utils/syncHelpers';

interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  profileLoading: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string, displayName: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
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
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [profileLoading, setProfileLoading] = useState(false);
  const userId = session?.user?.id ?? null;

  const loadProfile = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured) return;
    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_preset, bio, daily_goal_sessions, created_at, updated_at')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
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
        if (inserted) {
          setProfile(inserted as UserProfile);
        }
      }
    } catch {
      // Ağ hatasında mevcut profil durumunu koru
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session ?? null);
      setAuthLoading(false);
      if (data.session?.user?.id) {
        void loadProfile(data.session.user.id);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      setAuthLoading(false);
      if (nextSession?.user?.id) {
        void loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { ok: false, error: 'Supabase ortam değişkenleri yapılandırılmamış.' };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { ok: false, error: translateAuthErrorTr(error.message) };
    }
    return { ok: true };
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured) {
        return { ok: false, error: 'Supabase ortam değişkenleri yapılandırılmamış.' };
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
          },
        },
      });
      if (error) {
        return { ok: false, error: translateAuthErrorTr(error.message) };
      }
      if (data.user && !data.session) {
        return { ok: true, needsEmailConfirmation: true };
      }
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    await supabase.auth.signOut();
    setProfile(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: {
      display_name?: string | null;
      username?: string | null;
      avatar_preset?: AvatarPresetId;
      bio?: string | null;
      daily_goal_sessions?: number;
    }): Promise<AuthActionResult> => {
      if (!userId) return { ok: false, error: 'Oturum açık değil.' };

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
          return { ok: false, error: 'Bu kullanıcı adı başka bir kullanıcı tarafından alınılmış.' };
        }
        return { ok: false, error: translateAuthErrorTr(error.message) };
      }

      if (data) {
        setProfile(data as UserProfile);
      }
      return { ok: true };
    },
    [userId]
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
      profile,
      authLoading,
      profileLoading,
      signIn,
      signUp,
      signOut,
      updateProfile,
      refreshProfile,
    }),
    [
      session,
      profile,
      authLoading,
      profileLoading,
      signIn,
      signUp,
      signOut,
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
