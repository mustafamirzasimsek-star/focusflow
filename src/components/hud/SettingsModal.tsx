import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ClosePixelIcon, SettingsPixelIcon, TrashPixelIcon } from '@/components/icons/RetroIcons';
import { ProBadge } from '@/components/pro/ProBadge';
import { BevelButton } from '@/components/ui/BevelBox';
import { useAppData } from '@/context/AppDataContext';
import { useOnboarding } from '@/context/OnboardingContext';
import { useSubscription } from '@/context/SubscriptionContext';
import { useAppTheme } from '@/theme/ThemeContext';
import {
  FONTS,
  NUMERIC_TEXT_STYLE,
  PALETTES,
  RADIUS,
  SPACING,
  THEME_SHADOWS,
} from '@/theme/tokens';
import { SHOW_SUBSCRIPTIONS, type SubscriptionTier } from '@/types/subscription';
import { isProThemeMode, type ThemeMode } from '@/types/todo';
import { triggerSelectHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';
import type { MemoryStats } from '@/utils/todoHelpers';

interface SettingsModalProps {
  visible: boolean;
  stats: MemoryStats;
  onClose: () => void;
  onClearCompleted: () => void;
}

export function SettingsModal({
  visible,
  stats,
  onClose,
  onClearCompleted,
}: SettingsModalProps) {
  const { palette, settings, setThemeMode, toggleCrt, toggleHaptics, toggleSound } = useAppTheme();
  const {
    completed: onboardingCompleted,
    devForceShow,
    isDevToolsEnabled,
    openPreview,
    restartPreview,
    resetCompletion,
    toggleDevForceShow,
  } = useOnboarding();
  const { isPro, tier, openPaywall, setDevTier } = useSubscription();
  const { exportBackupJson, showToast } = useAppData();
  const { height: windowHeight } = useWindowDimensions();
  const shadows = THEME_SHADOWS[palette.mode];
  const dialogMaxHeight = Math.max(360, Math.round(windowHeight * 0.86));

  const [devExpanded, setDevExpanded] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleClose = () => {
    setDevExpanded(false);
    setConfirmClearOpen(false);
    onClose();
  };

  const toggleItems = [
    {
      id: 'crt',
      title: 'İnce Tarama Dokusu',
      description: 'Ultra hafif mat ekran dokusu',
      enabled: settings.crtEnabled,
      onPress: toggleCrt,
    },
    {
      id: 'haptics',
      title: 'Titreşim',
      description: 'Dokunsal tuş geri bildirimi',
      enabled: settings.hapticsEnabled,
      onPress: toggleHaptics,
    },
    {
      id: 'sound',
      title: 'Ses Efektleri',
      description: 'Yumuşak donanım tıklamaları',
      enabled: settings.soundEnabled,
      onPress: toggleSound,
    },
  ];

  const themeOptions: {
    mode: ThemeMode;
    title: string;
    subtitle: string;
    accessibilityLabel: string;
    preview: (typeof PALETTES)[ThemeMode];
    isProTheme: boolean;
  }[] = [
    {
      mode: 'klasik',
      title: PALETTES.klasik.label,
      subtitle: 'Sıcak nötr',
      accessibilityLabel: 'Fildişi Açık temasını seç',
      preview: PALETTES.klasik,
      isProTheme: false,
    },
    {
      mode: 'bios',
      title: PALETTES.bios.label,
      subtitle: 'Mat grafit',
      accessibilityLabel: 'Grafit Gece temasını seç',
      preview: PALETTES.bios,
      isProTheme: false,
    },
    {
      mode: 'amber',
      title: PALETTES.amber.label,
      subtitle: 'Sıcak kehribar',
      accessibilityLabel: 'Obsidyen Kehribar Pro temasını seç',
      preview: PALETTES.amber,
      isProTheme: isProThemeMode('amber'),
    },
    {
      mode: 'sage',
      title: PALETTES.sage.label,
      subtitle: 'Mat adaçayı',
      accessibilityLabel: 'Stüdyo Adaçayı Pro temasını seç',
      preview: PALETTES.sage,
      isProTheme: isProThemeMode('sage'),
    },
  ];

  const devTierOptions: { id: SubscriptionTier; label: string }[] = [
    { id: 'free', label: 'Ücretsiz' },
    { id: 'monthly', label: 'Aylık' },
    { id: 'yearly', label: 'Yıllık' },
    { id: 'lifetime', label: 'Ömür Boyu' },
  ];

  const handleSelectTheme = (mode: ThemeMode, isProOnly: boolean) => {
    if (isProOnly && !isPro) {
      void triggerSelectHaptic(settings.hapticsEnabled);
      void playSoundEffect('click', settings.soundEnabled);
      onClose();
      openPaywall('themes');
      return;
    }
    setThemeMode(mode);
  };

  const handleExportBackup = async () => {
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    if (!isPro) {
      onClose();
      openPaywall('settings');
      return;
    }

    const json = exportBackupJson();
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `butino-yedek-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        await Share.share({
          title: 'Butino Veri Yedeği',
          message: json,
        });
      }
      showToast('Yedek oluşturuldu');
    } catch {
      showToast('Yedek oluşturulamadı');
    }
  };

  const hasCompleted = stats.completedCount > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={[styles.backdrop, { backgroundColor: palette.scrim }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ayarlar penceresini kapat"
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
        />

        <View style={[styles.dialogWrapper, shadows.floating]}>
          <View
            style={[
              styles.dialogSurface,
              {
                maxHeight: dialogMaxHeight,
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            {/* Üst Başlık Bandı */}
            <View
              style={[
                styles.headerBar,
                {
                  backgroundColor: palette.surfaceSecondary,
                  borderBottomColor: palette.borderSubtle,
                },
              ]}
            >
              <View style={styles.headerLeft}>
                <SettingsPixelIcon size={15} color={palette.inkMuted} />
                <Text
                  accessibilityRole="header"
                  style={[styles.headerTitle, { color: palette.ink, fontFamily: FONTS.uiBold }]}
                >
                  Ayarlar
                </Text>
                <View
                  style={[
                    styles.modeTag,
                    {
                      backgroundColor: palette.bgSecondary,
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.modeTagText,
                      NUMERIC_TEXT_STYLE,
                      { color: palette.inkMuted, fontFamily: FONTS.monoSemiBold },
                    ]}
                  >
                    {palette.shortTag}
                  </Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ayarları kapat"
                onPress={handleClose}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.closeBtn,
                  {
                    backgroundColor: pressed
                      ? palette.surfaceInteractive
                      : palette.surfaceElevated,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <ClosePixelIcon size={13} color={palette.ink} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.bodyScroll}
              contentContainerStyle={styles.body}
            >
              {/* Tema Seçici — Fildişi Açık & Grafit Gece */}
              <View style={styles.section}>
                <Text
                  style={[
                    styles.sectionEyebrow,
                    { color: palette.inkSubtle, fontFamily: FONTS.monoSemiBold },
                  ]}
                >
                  GÖRÜNÜM
                </Text>

                <View accessibilityRole="radiogroup" style={styles.themeGrid}>
                  {[themeOptions.slice(0, 2), themeOptions.slice(2, 4)].map((row, rowIdx) => (
                    <View key={rowIdx} style={styles.themeRow}>
                      {row.map((opt) => {
                        const selected = settings.themeMode === opt.mode;
                        const locked = opt.isProTheme && !isPro;
                        return (
                          <Pressable
                            key={opt.mode}
                            accessibilityRole="radio"
                            accessibilityState={{ selected }}
                            accessibilityLabel={
                              locked ? `${opt.accessibilityLabel} (Pro kilitli)` : opt.accessibilityLabel
                            }
                            onPress={() => handleSelectTheme(opt.mode, opt.isProTheme)}
                            style={({ pressed }) => [
                              styles.themeCard,
                              {
                                backgroundColor: selected
                                  ? palette.brand.primarySoft
                                  : pressed
                                  ? palette.surfaceInteractive
                                  : palette.surfaceSecondary,
                                borderColor: selected
                                  ? palette.brand.primary
                                  : palette.borderSubtle,
                              },
                            ]}
                          >
                            <View style={styles.themeCardTop}>
                              <View
                                style={[
                                  styles.swatchCanvas,
                                  {
                                    backgroundColor: opt.preview.bg,
                                    borderColor: opt.preview.borderSubtle,
                                  },
                                ]}
                              >
                                <View
                                  style={[
                                    styles.swatchCard,
                                    {
                                      backgroundColor: opt.preview.surface,
                                      borderColor: opt.preview.borderSubtle,
                                    },
                                  ]}
                                >
                                  <View
                                    style={[
                                      styles.swatchAccent,
                                      { backgroundColor: opt.preview.brand.primary },
                                    ]}
                                  />
                                </View>
                              </View>

                              {SHOW_SUBSCRIPTIONS && opt.isProTheme ? (
                                <ProBadge active={!locked} size="xs" />
                              ) : (
                                <View
                                  style={[
                                    styles.radioDotOuter,
                                    {
                                      borderColor: selected
                                        ? palette.brand.primary
                                        : palette.borderSubtle,
                                    },
                                  ]}
                                >
                                  {selected ? (
                                    <View
                                      style={[
                                        styles.radioDotInner,
                                        { backgroundColor: palette.brand.primary },
                                      ]}
                                    />
                                  ) : null}
                                </View>
                              )}
                            </View>

                            <View style={styles.themeCardLabels}>
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.themeBtnText,
                                  {
                                    color: selected ? palette.brand.primary : palette.ink,
                                    fontFamily: FONTS.uiBold,
                                  },
                                ]}
                              >
                                {opt.title}
                              </Text>
                              <Text
                                numberOfLines={1}
                                style={[
                                  styles.themeBtnSub,
                                  { color: palette.inkMuted, fontFamily: FONTS.ui },
                                ]}
                              >
                                {locked ? `${opt.subtitle} · Kilitli` : opt.subtitle}
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  ))}
                </View>
              </View>

              {/* Donanım Tercihleri */}
              <View style={styles.section}>
                <Text
                  style={[
                    styles.sectionEyebrow,
                    { color: palette.inkSubtle, fontFamily: FONTS.monoSemiBold },
                  ]}
                >
                  TERCİHLER
                </Text>

                <View
                  style={[
                    styles.togglesContainer,
                    {
                      backgroundColor: palette.bgSecondary,
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                >
                  {toggleItems.map((item, idx) => (
                    <React.Fragment key={item.id}>
                      {idx > 0 ? (
                        <View style={[styles.divider, { backgroundColor: palette.divider }]} />
                      ) : null}
                      <Pressable
                        accessibilityRole="switch"
                        accessibilityState={{ checked: item.enabled }}
                        accessibilityLabel={`${item.title}: ${item.enabled ? 'Açık' : 'Kapalı'}`}
                        onPress={item.onPress}
                        style={({ pressed }) => [
                          styles.toggleRow,
                          pressed && { backgroundColor: palette.surfaceInteractive },
                        ]}
                      >
                        <View style={styles.toggleMeta}>
                          <Text
                            style={[
                              styles.toggleTitle,
                              { color: palette.ink, fontFamily: FONTS.uiSemiBold },
                            ]}
                          >
                            {item.title}
                          </Text>
                          <Text
                            style={[
                              styles.toggleDesc,
                              { color: palette.inkMuted, fontFamily: FONTS.ui },
                            ]}
                          >
                            {item.description}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.statusPill,
                            {
                              backgroundColor: item.enabled
                                ? palette.successSoft
                                : palette.surfaceSecondary,
                              borderColor: item.enabled
                                ? palette.success
                                : palette.borderSubtle,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.statusLed,
                              {
                                backgroundColor: item.enabled
                                  ? palette.success
                                  : palette.inkSubtle,
                              },
                            ]}
                          />
                          <Text
                            style={[
                              styles.statusPillText,
                              {
                                color: item.enabled ? palette.success : palette.inkMuted,
                                fontFamily: FONTS.monoSemiBold,
                              },
                            ]}
                          >
                            {item.enabled ? 'AÇIK' : 'KAPALI'}
                          </Text>
                        </View>
                      </Pressable>
                    </React.Fragment>
                  ))}
                </View>
              </View>

              {/* Tamamlananları Temizle (Satır içi 1 adımlı onay ile güvenli) */}
              {confirmClearOpen && hasCompleted ? (
                <View
                  style={[
                    styles.confirmClearBox,
                    {
                      backgroundColor: palette.dangerSoft,
                      borderColor: palette.danger,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.confirmClearPrompt,
                      NUMERIC_TEXT_STYLE,
                      { color: palette.ink, fontFamily: FONTS.uiSemiBold },
                    ]}
                  >
                    Tamamlanan {stats.completedCount} görev silinsin mi?
                  </Text>
                  <View style={styles.confirmClearActions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Temizlemeyi iptal et"
                      onPress={() => {
                        void triggerSelectHaptic(settings.hapticsEnabled);
                        setConfirmClearOpen(false);
                      }}
                      style={({ pressed }) => [
                        styles.confirmActionBtn,
                        {
                          backgroundColor: pressed
                            ? palette.surfaceInteractive
                            : palette.surfaceElevated,
                          borderColor: palette.borderSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.confirmActionText,
                          { color: palette.ink, fontFamily: FONTS.uiSemiBold },
                        ]}
                      >
                        Vazgeç
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Tamamlanan görevleri kalıcı olarak temizle"
                      onPress={() => {
                        setConfirmClearOpen(false);
                        onClearCompleted();
                        onClose();
                      }}
                      style={({ pressed }) => [
                        styles.confirmActionBtn,
                        {
                          backgroundColor: palette.danger,
                          borderColor: palette.danger,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.confirmActionText,
                          { color: palette.brand.onPrimary, fontFamily: FONTS.uiBold },
                        ]}
                      >
                        Temizle
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <BevelButton
                  accessibilityRole="button"
                  accessibilityLabel={
                    hasCompleted
                      ? `Tamamlanan ${stats.completedCount} görevi temizle`
                      : 'Temizlenecek tamamlanmış görev yok'
                  }
                  accessibilityState={{ disabled: !hasCompleted }}
                  disabled={!hasCompleted}
                  onPress={() => {
                    void triggerSelectHaptic(settings.hapticsEnabled);
                    void playSoundEffect('click', settings.soundEnabled);
                    setConfirmClearOpen(true);
                  }}
                  backgroundColor={hasCompleted ? palette.dangerSoft : palette.bgSecondary}
                  pressedBackgroundColor={palette.dangerSoft}
                  style={{
                    borderColor: hasCompleted ? palette.danger : palette.borderSubtle,
                  }}
                  contentStyle={[
                    styles.clearBtnContent,
                    { opacity: hasCompleted ? 1 : 0.48 },
                  ]}
                >
                  <TrashPixelIcon size={14} color={palette.danger} />
                  <Text
                    style={[
                      styles.clearBtnText,
                      { color: palette.danger, fontFamily: FONTS.uiBold },
                    ]}
                  >
                    Tamamlananları Temizle
                  </Text>
                  <View
                    style={[
                      styles.countBadge,
                      {
                        backgroundColor: palette.surfaceElevated,
                        borderColor: hasCompleted ? palette.danger : palette.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.countBadgeText,
                        NUMERIC_TEXT_STYLE,
                        { color: palette.danger, fontFamily: FONTS.numericBold },
                      ]}
                    >
                      {stats.completedCount}
                    </Text>
                  </View>
                </BevelButton>
              )}

              {/* Veri & Hakkında */}
              <View style={styles.section}>
                <Text
                  style={[
                    styles.sectionEyebrow,
                    { color: palette.inkSubtle, fontFamily: FONTS.monoSemiBold },
                  ]}
                >
                  VERİ & HAKKINDA
                </Text>

                <View
                  style={[
                    styles.togglesContainer,
                    {
                      backgroundColor: palette.bgSecondary,
                      borderColor: palette.borderSubtle,
                    },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      isPro
                        ? 'Verileri JSON olarak yedekle'
                        : 'Verileri JSON olarak yedekle (Butino Pro)'
                    }
                    onPress={() => void handleExportBackup()}
                    style={({ pressed }) => [
                      styles.toggleRow,
                      pressed && { backgroundColor: palette.surfaceInteractive },
                    ]}
                  >
                    <View style={styles.toggleMeta}>
                      <Text
                        style={[
                          styles.toggleTitle,
                          { color: palette.ink, fontFamily: FONTS.uiSemiBold },
                        ]}
                      >
                        Verileri Yedekle (JSON)
                      </Text>
                      <Text
                        style={[
                          styles.toggleDesc,
                          { color: palette.inkMuted, fontFamily: FONTS.ui },
                        ]}
                      >
                        Görevler, odak geçmişi ve oturum günlüğü
                      </Text>
                    </View>

                    {isPro ? (
                      <View
                        style={[
                          styles.devStatusBadge,
                          {
                            backgroundColor: palette.brand.primarySoft,
                            borderColor: palette.brand.primaryBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.devStatusBadgeText,
                            { color: palette.brand.primary, fontFamily: FONTS.monoSemiBold },
                          ]}
                        >
                          DIŞA AKTAR
                        </Text>
                      </View>
                    ) : (
                      <ProBadge size="xs" />
                    )}
                  </Pressable>

                  <View style={[styles.divider, { backgroundColor: palette.divider }]} />

                  <View style={styles.aboutRow}>
                    <Text
                      style={[
                        styles.aboutBrand,
                        { color: palette.inkMuted, fontFamily: FONTS.uiMedium },
                      ]}
                    >
                      Butino
                    </Text>
                    <Text
                      style={[
                        styles.aboutVersion,
                        NUMERIC_TEXT_STYLE,
                        { color: palette.inkSubtle, fontFamily: FONTS.numeric },
                      ]}
                    >
                      Butino v1.0
                    </Text>
                  </View>
                </View>
              </View>

              {/* Geliştirici Araçları (Tekil açılır-kapanır akordeon — varsayılan kapalı) */}
              {isDevToolsEnabled ? (
                <View style={styles.section}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: devExpanded }}
                    accessibilityLabel="Geliştirici araçlarını aç veya kapat"
                    onPress={() => {
                      void triggerSelectHaptic(settings.hapticsEnabled);
                      void playSoundEffect('click', settings.soundEnabled);
                      setDevExpanded((prev) => !prev);
                    }}
                    style={({ pressed }) => [
                      styles.devAccordionHeader,
                      {
                        backgroundColor: pressed
                          ? palette.surfaceInteractive
                          : palette.bgSecondary,
                        borderColor: palette.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.devAccordionTitle,
                        { color: palette.inkMuted, fontFamily: FONTS.uiSemiBold },
                      ]}
                    >
                      Geliştirici Araçları
                    </Text>
                    <Text
                      style={[
                        styles.devAccordionChevron,
                        { color: palette.inkSubtle, fontFamily: FONTS.monoSemiBold },
                      ]}
                    >
                      {devExpanded ? '▴' : '▾'}
                    </Text>
                  </Pressable>

                  {devExpanded ? (
                    <View
                      style={[
                        styles.togglesContainer,
                        {
                          backgroundColor: palette.bgSecondary,
                          borderColor: palette.borderSubtle,
                        },
                      ]}
                    >
                      {/* Tanıtım Hikayesi Kontrolleri */}
                      <View style={styles.devSubHeader}>
                        <Text
                          style={[
                            styles.sectionEyebrow,
                            { color: palette.inkSubtle, fontFamily: FONTS.monoSemiBold },
                          ]}
                        >
                          TANITIM HİKAYESİ
                        </Text>
                      </View>

                      <View style={styles.devActionsRow}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Tanıtım hikayesini önizle"
                          onPress={() => {
                            void triggerSelectHaptic(settings.hapticsEnabled);
                            void playSoundEffect('click', settings.soundEnabled);
                            onClose();
                            openPreview(0);
                          }}
                          style={({ pressed }) => [
                            styles.devActionBtn,
                            {
                              backgroundColor: pressed
                                ? palette.surfaceInteractive
                                : palette.brand.primarySoft,
                              borderColor: palette.brand.primaryBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.devActionText,
                              { color: palette.brand.primary, fontFamily: FONTS.uiSemiBold },
                            ]}
                          >
                            Hikayeyi Önizle
                          </Text>
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Tanıtım hikayesini baştan başlat"
                          onPress={() => {
                            void triggerSelectHaptic(settings.hapticsEnabled);
                            void playSoundEffect('click', settings.soundEnabled);
                            onClose();
                            restartPreview();
                          }}
                          style={({ pressed }) => [
                            styles.devActionBtn,
                            {
                              backgroundColor: pressed
                                ? palette.surfaceInteractive
                                : palette.surfaceSecondary,
                              borderColor: palette.borderSubtle,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.devActionText,
                              { color: palette.ink, fontFamily: FONTS.uiSemiBold },
                            ]}
                          >
                            Baştan Başlat
                          </Text>
                        </Pressable>
                      </View>

                      <View style={[styles.divider, { backgroundColor: palette.divider }]} />

                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Tanıtım durumunu sıfırla, mevcut durum: ${
                          onboardingCompleted ? 'Tamamlandı' : 'İlk Giriş'
                        }`}
                        onPress={() => {
                          void triggerSelectHaptic(settings.hapticsEnabled);
                          void playSoundEffect('click', settings.soundEnabled);
                          resetCompletion();
                        }}
                        style={({ pressed }) => [
                          styles.toggleRow,
                          pressed && { backgroundColor: palette.surfaceInteractive },
                        ]}
                      >
                        <View style={styles.toggleMeta}>
                          <Text
                            style={[
                              styles.toggleTitle,
                              { color: palette.ink, fontFamily: FONTS.uiSemiBold },
                            ]}
                          >
                            Durumu Sıfırla
                          </Text>
                          <Text
                            style={[
                              styles.toggleDesc,
                              { color: palette.inkMuted, fontFamily: FONTS.ui },
                            ]}
                          >
                            İlk açılış durumuna döndür
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.devStatusBadge,
                            {
                              backgroundColor: onboardingCompleted
                                ? palette.successSoft
                                : palette.brand.primarySoft,
                              borderColor: onboardingCompleted
                                ? palette.success
                                : palette.brand.primaryBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.devStatusBadgeText,
                              {
                                color: onboardingCompleted
                                  ? palette.success
                                  : palette.brand.primary,
                                fontFamily: FONTS.monoSemiBold,
                              },
                            ]}
                          >
                            {onboardingCompleted ? 'Tamamlandı' : 'İlk Giriş'}
                          </Text>
                        </View>
                      </Pressable>

                      <View style={[styles.divider, { backgroundColor: palette.divider }]} />

                      <Pressable
                        accessibilityRole="switch"
                        accessibilityState={{ checked: devForceShow }}
                        accessibilityLabel={`Açılışta Zorla Göster: ${
                          devForceShow ? 'Açık' : 'Kapalı'
                        }`}
                        onPress={() => {
                          void triggerSelectHaptic(settings.hapticsEnabled);
                          void playSoundEffect('click', settings.soundEnabled);
                          toggleDevForceShow();
                        }}
                        style={({ pressed }) => [
                          styles.toggleRow,
                          pressed && { backgroundColor: palette.surfaceInteractive },
                        ]}
                      >
                        <View style={styles.toggleMeta}>
                          <Text
                            style={[
                              styles.toggleTitle,
                              { color: palette.ink, fontFamily: FONTS.uiSemiBold },
                            ]}
                          >
                            Açılışta Zorla Göster
                          </Text>
                          <Text
                            style={[
                              styles.toggleDesc,
                              { color: palette.inkMuted, fontFamily: FONTS.ui },
                            ]}
                          >
                            Her yenilemede hikayeyi otomatik aç
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.statusPill,
                            {
                              backgroundColor: devForceShow
                                ? palette.successSoft
                                : palette.surfaceSecondary,
                              borderColor: devForceShow
                                ? palette.success
                                : palette.borderSubtle,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.statusLed,
                              {
                                backgroundColor: devForceShow
                                  ? palette.success
                                  : palette.inkSubtle,
                              },
                            ]}
                          />
                          <Text
                            style={[
                              styles.statusPillText,
                              {
                                color: devForceShow ? palette.success : palette.inkMuted,
                                fontFamily: FONTS.monoSemiBold,
                              },
                            ]}
                          >
                            {devForceShow ? 'AÇIK' : 'KAPALI'}
                          </Text>
                        </View>
                      </Pressable>

                      {SHOW_SUBSCRIPTIONS ? (
                        <>
                          <View style={[styles.divider, { backgroundColor: palette.divider }]} />

                          {/* Üyelik Testi Kontrolleri */}
                          <View style={styles.devSubHeader}>
                            <Text
                              style={[
                                styles.sectionEyebrow,
                                { color: palette.inkSubtle, fontFamily: FONTS.monoSemiBold },
                              ]}
                            >
                              ÜYELİK TESTİ
                            </Text>
                          </View>

                          <View style={styles.devActionsRow}>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel="Butino Pro üyelik ekranını aç"
                              onPress={() => {
                                void triggerSelectHaptic(settings.hapticsEnabled);
                                void playSoundEffect('click', settings.soundEnabled);
                                onClose();
                                openPaywall('settings');
                              }}
                              style={({ pressed }) => [
                                styles.devActionBtn,
                                {
                                  backgroundColor: pressed
                                    ? palette.surfaceInteractive
                                    : palette.brand.primarySoft,
                                  borderColor: palette.brand.primaryBorder,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.devActionText,
                                  { color: palette.brand.primary, fontFamily: FONTS.uiSemiBold },
                                ]}
                              >
                                Üyelik Ekranını Aç
                              </Text>
                            </Pressable>
                          </View>

                          <View style={[styles.divider, { backgroundColor: palette.divider }]} />

                          <View style={styles.devTierGrid}>
                            {devTierOptions.map((item) => {
                              const active = tier === item.id;
                              return (
                                <Pressable
                                  key={item.id}
                                  accessibilityRole="button"
                                  accessibilityState={{ selected: active }}
                                  accessibilityLabel={`Üyelik seviyesini ${item.label} yap`}
                                  onPress={() => {
                                    void triggerSelectHaptic(settings.hapticsEnabled);
                                    void playSoundEffect('click', settings.soundEnabled);
                                    setDevTier(item.id);
                                  }}
                                  style={({ pressed }) => [
                                    styles.devTierPill,
                                    {
                                      backgroundColor: active
                                        ? palette.brand.primarySoft
                                        : pressed
                                        ? palette.surfaceInteractive
                                        : palette.surfaceSecondary,
                                      borderColor: active
                                        ? palette.brand.primary
                                        : palette.borderSubtle,
                                    },
                                  ]}
                                >
                                  <Text
                                    numberOfLines={1}
                                    style={[
                                      styles.devTierPillText,
                                      {
                                        color: active ? palette.brand.primary : palette.inkMuted,
                                        fontFamily: FONTS.uiSemiBold,
                                      },
                                    ]}
                                  >
                                    {item.label}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        </>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  dialogWrapper: {
    width: '100%',
    maxWidth: 416,
    alignSelf: 'center',
    borderRadius: RADIUS.lg,
  },
  dialogSurface: {
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: 13,
    borderBottomWidth: 1,
    gap: SPACING.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  modeTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  modeTagText: {
    fontSize: 9.5,
    letterSpacing: 0.6,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyScroll: {
    flexShrink: 1,
  },
  body: {
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  section: {
    gap: 9,
  },
  sectionEyebrow: {
    fontSize: 10,
    letterSpacing: 1.1,
  },
  themeGrid: {
    gap: 8,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 10,
  },
  themeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  swatchCanvas: {
    width: 34,
    height: 24,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    padding: 3,
    justifyContent: 'center',
  },
  swatchCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 2,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  swatchAccent: {
    width: 10,
    height: 4,
    borderRadius: 1,
  },
  radioDotOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  themeCardLabels: {
    gap: 2,
  },
  themeBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  themeBtnSub: {
    fontSize: 11.5,
    lineHeight: 15,
  },
  togglesContainer: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 11,
    minHeight: 54,
    gap: 10,
  },
  toggleMeta: {
    flex: 1,
    gap: 2,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  toggleDesc: {
    fontSize: 11.5,
    lineHeight: 15,
  },
  divider: {
    height: 1,
    marginHorizontal: 13,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    minWidth: 72,
    justifyContent: 'center',
  },
  statusLed: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusPillText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  clearBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  clearBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  confirmClearBox: {
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 10,
  },
  confirmClearPrompt: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  confirmClearActions: {
    flexDirection: 'row',
    gap: 8,
  },
  confirmActionBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  devAccordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  devAccordionTitle: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  devAccordionChevron: {
    fontSize: 12,
  },
  devSubHeader: {
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 2,
  },
  countBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    minWidth: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: 12,
    lineHeight: 15,
  },
  devActionsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  devActionBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingVertical: 9,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  devStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devStatusBadgeText: {
    fontSize: 10,
    letterSpacing: 0.3,
  },
  devTierGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  devTierPill: {
    flexGrow: 1,
    minWidth: '45%',
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devTierPillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  aboutBrand: {
    fontSize: 12,
    fontWeight: '500',
  },
  aboutVersion: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
});
