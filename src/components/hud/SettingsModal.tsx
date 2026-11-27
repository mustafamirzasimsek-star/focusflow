import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { ClosePixelIcon, SettingsPixelIcon, TrashPixelIcon } from '@/components/icons/RetroIcons';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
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

  const toggleItems = [
    {
      id: 'crt',
      title: 'CRT Tarama Çizgileri',
      desc: 'Hafif tüplü monitör dokusu',
      enabled: settings.crtEnabled,
      onPress: toggleCrt,
    },
    {
      id: 'haptics',
      title: 'Dokunsal Geri Bildirim',
      desc: 'Menü geçişlerinde hafif titreşim',
      enabled: settings.hapticsEnabled,
      onPress: toggleHaptics,
    },
    {
      id: 'sound',
      title: 'Ses Efektleri',
      desc: 'Sayaç zili, tamamlama ve tuş sesi',
      enabled: settings.soundEnabled,
      onPress: toggleSound,
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.dialogWrapper}>
          <BevelBox backgroundColor={palette.surface} innerStyle={styles.dialogInner}>
            <View
              style={[
                styles.headerBar,
                { backgroundColor: palette.surfaceAlt, borderBottomColor: palette.bevelOutline },
              ]}
            >
              <View style={styles.headerLeft}>
                <SettingsPixelIcon size={16} color={palette.ink} />
                <Text style={[styles.headerTitle, { color: palette.ink, fontFamily: FONTS.displayBold }]}>
                  SİSTEM AYARLARI
                </Text>
              </View>

              <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
                <ClosePixelIcon size={15} color={palette.ink} />
              </Pressable>
            </View>

            <View style={styles.body}>
              {/* Tema Seçimi */}
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
                  KONSOL TEMASI
                </Text>
                <View style={styles.themeRow}>
                  <BevelButton
                    active={settings.themeMode === 'klasik'}
                    onPress={() => setThemeMode('klasik')}
                    backgroundColor={
                      settings.themeMode === 'klasik' ? palette.primarySoft : palette.surfaceAlt
                    }
                    style={styles.flexBtn}
                    contentStyle={styles.themeBtnContent}
                  >
                    <View style={[styles.swatch, { backgroundColor: '#D8D5CD', borderColor: '#2B54C7' }]} />
                    <Text
                      style={[
                        styles.themeBtnText,
                        {
                          color: settings.themeMode === 'klasik' ? palette.primary : palette.ink,
                          fontFamily: FONTS.displayBold,
                        },
                      ]}
                    >
                      KLASİK GRİ
                    </Text>
                  </BevelButton>

                  <BevelButton
                    active={settings.themeMode === 'bios'}
                    onPress={() => setThemeMode('bios')}
                    backgroundColor={
                      settings.themeMode === 'bios' ? palette.primarySoft : palette.surfaceAlt
                    }
                    style={styles.flexBtn}
                    contentStyle={styles.themeBtnContent}
                  >
                    <View style={[styles.swatch, { backgroundColor: '#131826', borderColor: '#5ED6E8' }]} />
                    <Text
                      style={[
                        styles.themeBtnText,
                        {
                          color: settings.themeMode === 'bios' ? palette.primary : palette.ink,
                          fontFamily: FONTS.displayBold,
                        },
                      ]}
                    >
                      GECE BIOS
                    </Text>
                  </BevelButton>
                </View>
              </View>

              {/* Görsel & Dokunsal Ayarlar */}
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
                  EKRAN VE HİSSİYAT
                </Text>

                <BevelBox variant="inset" backgroundColor={palette.surfaceAlt} innerStyle={styles.togglesList}>
                  {toggleItems.map((item, idx) => (
                    <React.Fragment key={item.id}>
                      {idx > 0 ? (
                        <View style={[styles.divider, { backgroundColor: palette.bevelDark }]} />
                      ) : null}
                      <Pressable onPress={item.onPress} style={styles.toggleRow}>
                        <View style={styles.toggleInfo}>
                          <Text style={[styles.toggleTitle, { color: palette.ink, fontFamily: FONTS.monoSemiBold }]}>
                            {item.title}
                          </Text>
                          <Text style={[styles.toggleDesc, { color: palette.inkMuted, fontFamily: FONTS.mono }]}>
                            {item.desc}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusPill,
                            {
                              backgroundColor: item.enabled ? palette.successSoft : palette.surface,
                              borderColor: item.enabled ? palette.success : palette.bevelDark,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusPillText,
                              {
                                color: item.enabled ? palette.success : palette.inkMuted,
                                fontFamily: FONTS.displayBold,
                              },
                            ]}
                          >
                            {item.enabled ? 'AÇIK' : 'KAPALI'}
                          </Text>
                        </View>
                      </Pressable>
                    </React.Fragment>
                  ))}
                </BevelBox>
              </View>

              {/* Bellek Bakımı */}
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
                  BELLEK KARTI BAKIMI
                </Text>
                <BevelButton
                  disabled={stats.completedCount === 0}
                  onPress={() => {
                    onClearCompleted();
                    onClose();
                  }}
                  backgroundColor={stats.completedCount > 0 ? palette.dangerSoft : palette.surfaceAlt}
                  contentStyle={[
                    styles.clearBtnContent,
                    { opacity: stats.completedCount > 0 ? 1 : 0.5 },
                  ]}
                >
                  <TrashPixelIcon size={15} color={palette.danger} />
                  <Text
                    style={[
                      styles.clearBtnText,
                      { color: palette.danger, fontFamily: FONTS.displayBold },
                    ]}
                  >
                    TAMAMLANANLARI TEMİZLE ({stats.completedCount})
                  </Text>
                </BevelButton>
              </View>
            </View>
          </BevelBox>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 14, 24, 0.55)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  dialogWrapper: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  dialogInner: {
    overflow: 'hidden',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1.5,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    letterSpacing: 0.6,
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    padding: SPACING.lg,
    gap: SPACING.lg,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },
  themeBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  swatch: {
    width: 14,
    height: 14,
    borderWidth: 2,
  },
  themeBtnText: {
    fontSize: 13,
    letterSpacing: 0.4,
  },
  togglesList: {
    padding: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 12,
  },
  toggleInfo: {
    flex: 1,
    gap: 2,
  },
  toggleTitle: {
    fontSize: 13,
  },
  toggleDesc: {
    fontSize: 11,
  },
  divider: {
    height: 1,
    opacity: 0.35,
    marginHorizontal: 10,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1.5,
  },
  statusPillText: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  clearBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
  },
  clearBtnText: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
});
