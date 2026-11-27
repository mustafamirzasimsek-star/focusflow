import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthTerminalCard } from '@/components/auth/AuthTerminalCard';
import {
  LogoutPixelIcon,
  LowPolyCrystal,
  MemoryCardIcon,
  ProfilePixelIcon,
  SettingsPixelIcon,
  ShieldPixelIcon,
  SyncPixelIcon,
  ThemeConsoleIcon,
  TimerPixelIcon,
} from '@/components/icons/RetroIcons';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import { AVATAR_PRESETS, type AvatarPresetId } from '@/types/auth';
import { triggerSelectHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';

function renderAvatarIcon(
  presetId: AvatarPresetId,
  size: number,
  color: string,
  isDark: boolean
) {
  if (presetId === 'crystal') {
    return (
      <LowPolyCrystal
        size={size}
        primaryColor={color}
        lightColor={isDark ? '#A5F0FA' : '#7BA0FF'}
        darkColor={isDark ? '#256B80' : '#1A368A'}
      />
    );
  }
  if (presetId === 'memory_card') return <MemoryCardIcon size={size} color={color} />;
  if (presetId === 'hourglass') return <TimerPixelIcon size={size} color={color} />;
  return <ShieldPixelIcon size={size} color={color} />;
}

export default function ProfileScreen() {
  const { palette, settings, toggleThemeMode } = useAppTheme();
  const { user, profile, authLoading, signOut, updateProfile } = useAuth();
  const {
    stats,
    dailyStats,
    totalPomodoroStats,
    syncStatus,
    syncNow,
    openSettings,
    showToast,
  } = useAppData();

  const [draftDisplayName, setDraftDisplayName] = useState<string | null>(null);
  const [draftUsername, setDraftUsername] = useState<string | null>(null);
  const [draftAvatar, setDraftAvatar] = useState<AvatarPresetId | null>(null);
  const [draftGoal, setDraftGoal] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncingManual, setSyncingManual] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const displayName = draftDisplayName ?? profile?.display_name ?? '';
  const username = draftUsername ?? profile?.username ?? '';
  const avatarPreset = draftAvatar ?? profile?.avatar_preset ?? 'crystal';
  const dailyGoal = draftGoal ?? profile?.daily_goal_sessions ?? 4;

  const hasChanges =
    draftDisplayName !== null ||
    draftUsername !== null ||
    draftAvatar !== null ||
    draftGoal !== null;

  const handleSaveProfile = async () => {
    setProfileError(null);
    const trimmedUsername = username.trim();
    if (trimmedUsername.length > 0 && trimmedUsername.length < 3) {
      setProfileError('Kullanıcı adı en az 3 karakter olmalıdır.');
      return;
    }

    setSaving(true);
    try {
      const res = await updateProfile({
        display_name: displayName.trim() || null,
        username: trimmedUsername || null,
        avatar_preset: avatarPreset,
        daily_goal_sessions: dailyGoal,
      });

      if (!res.ok) {
        setProfileError(res.error ?? 'Profil güncellenemedi.');
      } else {
        void triggerSuccessHaptic(settings.hapticsEnabled);
        void playSoundEffect('complete', settings.soundEnabled);
        setDraftDisplayName(null);
        setDraftUsername(null);
        setDraftAvatar(null);
        setDraftGoal(null);
        showToast('PROFİL KARTI GÜNCELLENDİ');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleManualSync = async () => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setSyncingManual(true);
    try {
      await syncNow();
      showToast('BULUT İLE SENKRONİZE EDİLDİ');
    } finally {
      setSyncingManual(false);
    }
  };

  const handleSignOut = async () => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setDraftDisplayName(null);
    setDraftUsername(null);
    setDraftAvatar(null);
    setDraftGoal(null);
    await signOut();
    showToast('OTURUM KAPATILDI');
  };

  const goalProgressBlocks = Math.min(
    10,
    Math.round((dailyStats.completedSessions / Math.max(1, dailyGoal)) * 10)
  );

  const syncLabel =
    syncStatus === 'synced'
      ? 'BULUT // SENKRON'
      : syncStatus === 'syncing'
      ? 'SENKRONLANIYOR...'
      : syncStatus === 'error'
      ? 'BAĞLANTI HATASI'
      : 'YEREL MOD';

  const syncColor =
    syncStatus === 'synced'
      ? palette.success
      : syncStatus === 'syncing'
      ? palette.warning
      : syncStatus === 'error'
      ? palette.danger
      : palette.inkMuted;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.bg }]} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Üst Konsol Başlığı */}
        <BevelBox innerStyle={styles.headerInner}>
          <View style={styles.headerTopRow}>
            <View style={styles.brandRow}>
              <View
                style={[
                  styles.iconFrame,
                  { backgroundColor: palette.surfaceAlt, borderColor: palette.bevelDark },
                ]}
              >
                {user ? (
                  renderAvatarIcon(avatarPreset, 26, palette.primary, palette.isDark)
                ) : (
                  <ProfilePixelIcon size={24} color={palette.primary} />
                )}
              </View>
              <View>
                <Text style={[styles.title, { color: palette.ink, fontFamily: FONTS.displayBold }]}>
                  {user ? 'PROFİL KARTI' : 'KULLANICI GİRİŞİ'}
                </Text>
                <Text
                  style={[styles.subtitle, { color: palette.inkMuted, fontFamily: FONTS.monoMedium }]}
                >
                  KULLANICI.SYS // {palette.isDark ? 'BIOS' : 'KASA'}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <BevelButton
                accessibilityLabel="Temayı değiştir"
                onPress={toggleThemeMode}
                contentStyle={styles.iconBtn}
              >
                <ThemeConsoleIcon size={18} color={palette.ink} />
              </BevelButton>
              <BevelButton
                accessibilityLabel="Sistem ayarları"
                onPress={openSettings}
                contentStyle={styles.iconBtn}
              >
                <SettingsPixelIcon size={18} color={palette.ink} />
              </BevelButton>
            </View>
          </View>
        </BevelBox>

        {authLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="small" color={palette.primary} />
            <Text style={[styles.loadingText, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
              OTURUM KONTROL EDİLİYOR...
            </Text>
          </View>
        ) : !user ? (
          <AuthTerminalCard />
        ) : (
          <View style={styles.dashboard}>
            {/* Kimlik & Senkron Kartı */}
            <BevelBox innerStyle={styles.cardBody}>
              <View style={styles.identityHeader}>
                <View style={styles.identityText}>
                  <Text
                    numberOfLines={1}
                    style={[styles.userTitle, { color: palette.ink, fontFamily: FONTS.displayBold }]}
                  >
                    {displayName || 'Oyuncu'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.userEmail, { color: palette.inkMuted, fontFamily: FONTS.mono }]}
                  >
                    {user.email}
                  </Text>
                </View>

                <View
                  style={[
                    styles.syncBadge,
                    { backgroundColor: palette.surfaceAlt, borderColor: syncColor },
                  ]}
                >
                  <View style={[styles.syncLed, { backgroundColor: syncColor }]} />
                  <Text style={[styles.syncText, { color: syncColor, fontFamily: FONTS.display }]}>
                    {syncLabel}
                  </Text>
                </View>
              </View>

              {/* 4 Seçilebilir Retro Avatar */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
                  KONSOL ROZETİ
                </Text>
                <View style={styles.avatarGrid}>
                  {AVATAR_PRESETS.map((item) => {
                    const selected = avatarPreset === item.id;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          void triggerSelectHaptic(settings.hapticsEnabled);
                          void playSoundEffect('click', settings.soundEnabled);
                          setDraftAvatar(item.id);
                        }}
                        style={[
                          styles.avatarOption,
                          {
                            backgroundColor: selected ? palette.primarySoft : palette.surfaceAlt,
                            borderColor: selected ? palette.primary : palette.bevelDark,
                          },
                        ]}
                      >
                        {renderAvatarIcon(
                          item.id,
                          20,
                          selected ? palette.primary : palette.inkMuted,
                          palette.isDark
                        )}
                        <Text
                          style={[
                            styles.avatarLabel,
                            {
                              color: selected ? palette.primary : palette.inkMuted,
                              fontFamily: FONTS.display,
                            },
                          ]}
                        >
                          {item.label.toLocaleUpperCase('tr-TR')}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Görünen Ad & Kullanıcı Adı */}
              <View style={styles.inputsRow}>
                <View style={styles.inputCol}>
                  <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
                    GÖRÜNEN AD
                  </Text>
                  <BevelBox variant="inset" backgroundColor={palette.surfaceAlt}>
                    <TextInput
                      value={displayName}
                      onChangeText={(t) => {
                        setDraftDisplayName(t);
                        if (profileError) setProfileError(null);
                      }}
                      placeholder="Oyuncu Adı"
                      placeholderTextColor={palette.inkSubtle}
                      maxLength={40}
                      style={[styles.input, { color: palette.ink, fontFamily: FONTS.monoMedium }]}
                    />
                  </BevelBox>
                </View>

                <View style={styles.inputCol}>
                  <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
                    KULLANICI ADI
                  </Text>
                  <BevelBox variant="inset" backgroundColor={palette.surfaceAlt}>
                    <TextInput
                      value={username}
                      onChangeText={(t) => {
                        setDraftUsername(t.replace(/\s+/g, '').toLowerCase());
                        if (profileError) setProfileError(null);
                      }}
                      placeholder="@etiket"
                      placeholderTextColor={palette.inkSubtle}
                      autoCapitalize="none"
                      maxLength={24}
                      style={[styles.input, { color: palette.ink, fontFamily: FONTS.mono }]}
                    />
                  </BevelBox>
                </View>
              </View>

              {/* Günlük Odak Hedefi */}
              <View style={styles.goalSection}>
                <View style={styles.goalHeader}>
                  <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
                    GÜNLÜK ODAK HEDEFİ
                  </Text>
                  <View style={styles.goalControls}>
                    <Pressable
                      onPress={() => {
                        void triggerSelectHaptic(settings.hapticsEnabled);
                        setDraftGoal(Math.max(1, dailyGoal - 1));
                      }}
                      style={[
                        styles.stepBtn,
                        { backgroundColor: palette.surfaceAlt, borderColor: palette.bevelDark },
                      ]}
                    >
                      <Text style={[styles.stepBtnText, { color: palette.ink, fontFamily: FONTS.displayBold }]}>
                        -
                      </Text>
                    </Pressable>
                    <Text style={[styles.goalValue, { color: palette.ink, fontFamily: FONTS.monoSemiBold }]}>
                      {dailyStats.completedSessions}/{dailyGoal} OTURUM
                    </Text>
                    <Pressable
                      onPress={() => {
                        void triggerSelectHaptic(settings.hapticsEnabled);
                        setDraftGoal(Math.min(12, dailyGoal + 1));
                      }}
                      style={[
                        styles.stepBtn,
                        { backgroundColor: palette.surfaceAlt, borderColor: palette.bevelDark },
                      ]}
                    >
                      <Text style={[styles.stepBtnText, { color: palette.ink, fontFamily: FONTS.displayBold }]}>
                        +
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <BevelBox variant="inset" backgroundColor={palette.surfaceAlt} innerStyle={styles.goalBlocks}>
                  {Array.from({ length: 10 }).map((_, idx) => {
                    const filled = idx < goalProgressBlocks;
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.goalBlockCell,
                          {
                            backgroundColor: filled ? palette.success : 'transparent',
                            borderColor: filled
                              ? palette.bevelOutline
                              : palette.isDark
                              ? palette.bevelLight
                              : palette.bevelDark,
                            opacity: filled ? 1 : 0.45,
                          },
                        ]}
                      />
                    );
                  })}
                </BevelBox>
              </View>

              {profileError ? (
                <View
                  style={[
                    styles.errorBox,
                    { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                  ]}
                >
                  <Text style={[styles.errorText, { color: palette.danger, fontFamily: FONTS.mono }]}>
                    {profileError}
                  </Text>
                </View>
              ) : null}

              {hasChanges ? (
                <BevelButton
                  disabled={saving}
                  onPress={() => void handleSaveProfile()}
                  backgroundColor={palette.primary}
                  pressedBackgroundColor={palette.primary}
                  contentStyle={styles.saveBtnContent}
                >
                  <Text
                    style={[
                      styles.saveBtnText,
                      { color: palette.primaryText, fontFamily: FONTS.displayBold },
                    ]}
                  >
                    {saving ? 'KAYDEDİLİYOR...' : 'PROFİLİ KAYDET'}
                  </Text>
                </BevelButton>
              ) : null}
            </BevelBox>

            {/* 2x2 Ferah İstatistik Izgarası */}
            <View style={styles.statsGrid}>
              {[
                { label: 'AKTİF GÖREV', value: String(stats.activeCount), accent: palette.primary },
                { label: 'BİTEN GÖREV', value: String(stats.completedCount), accent: palette.success },
                { label: 'BUGÜN ODAK', value: `${dailyStats.completedSessions}×`, accent: palette.warning },
                { label: 'TOPLAM ODAK', value: `${totalPomodoroStats.totalMinutes} dk`, accent: palette.violet },
              ].map((stat) => (
                <BevelBox key={stat.label} style={styles.statCard} innerStyle={styles.statCardInner}>
                  <Text style={[styles.statLabel, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
                    {stat.label}
                  </Text>
                  <Text style={[styles.statValue, { color: stat.accent, fontFamily: FONTS.displayBold }]}>
                    {stat.value}
                  </Text>
                </BevelBox>
              ))}
            </View>

            {/* Hesap Eylemleri */}
            <View style={styles.footerActions}>
              <BevelButton
                disabled={syncingManual}
                onPress={() => void handleManualSync()}
                style={styles.flexBtn}
                contentStyle={styles.footerBtnContent}
              >
                <SyncPixelIcon size={15} color={palette.primary} />
                <Text
                  style={[styles.footerBtnText, { color: palette.primary, fontFamily: FONTS.displayBold }]}
                >
                  {syncingManual ? 'SENKRON...' : 'SENKRONİZE ET'}
                </Text>
              </BevelButton>

              <BevelButton
                onPress={() => void handleSignOut()}
                backgroundColor={palette.dangerSoft}
                style={styles.flexBtn}
                contentStyle={styles.footerBtnContent}
              >
                <LogoutPixelIcon size={15} color={palette.danger} />
                <Text
                  style={[styles.footerBtnText, { color: palette.danger, fontFamily: FONTS.displayBold }]}
                >
                  OTURUMU KAPAT
                </Text>
              </BevelButton>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: 28,
    gap: SPACING.md,
  },
  headerInner: {
    padding: SPACING.md,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  iconFrame: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  title: {
    fontSize: 22,
    letterSpacing: 0.8,
    lineHeight: 24,
  },
  subtitle: {
    fontSize: 11,
    letterSpacing: 0.4,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingState: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    letterSpacing: 0.5,
  },
  dashboard: {
    gap: SPACING.md,
  },
  cardBody: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  identityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  userTitle: {
    fontSize: 18,
    letterSpacing: 0.4,
  },
  userEmail: {
    fontSize: 11,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  syncLed: {
    width: 6,
    height: 6,
  },
  syncText: {
    fontSize: 10,
    letterSpacing: 0.4,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  avatarGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  avatarOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 4,
    borderWidth: 1.5,
  },
  avatarLabel: {
    fontSize: 10,
    letterSpacing: 0.3,
  },
  inputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputCol: {
    flex: 1,
    gap: 5,
  },
  input: {
    paddingHorizontal: 9,
    paddingVertical: 8,
    fontSize: 12,
  },
  goalSection: {
    gap: 6,
  },
  goalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  goalControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 26,
    height: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontSize: 14,
    lineHeight: 16,
  },
  goalValue: {
    fontSize: 11,
  },
  goalBlocks: {
    flexDirection: 'row',
    padding: 4,
    gap: 3,
  },
  goalBlockCell: {
    flex: 1,
    height: 9,
    borderWidth: 1,
  },
  errorBox: {
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  errorText: {
    fontSize: 12,
  },
  saveBtnContent: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 13,
    letterSpacing: 0.6,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
  },
  statCardInner: {
    padding: 12,
    gap: 4,
  },
  statLabel: {
    fontSize: 11,
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 22,
    letterSpacing: 0.4,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },
  footerBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
  },
  footerBtnText: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
});
