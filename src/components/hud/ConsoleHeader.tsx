import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  LowPolyCrystal,
  MemoryCardIcon,
  SettingsPixelIcon,
  ThemeConsoleIcon,
} from '@/components/icons/RetroIcons';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import type { MemoryStats } from '@/utils/todoHelpers';

interface ConsoleHeaderProps {
  stats: MemoryStats;
  onOpenSettings: () => void;
}

export function ConsoleHeader({ stats, onOpenSettings }: ConsoleHeaderProps) {
  const { palette, toggleThemeMode } = useAppTheme();
  const { syncStatus } = useAppData();

  const syncSuffix =
    syncStatus === 'synced'
      ? ' · BULUT'
      : syncStatus === 'syncing'
      ? ' · SENKRON'
      : syncStatus === 'error'
      ? ' · ÇEVRİMDIŞI'
      : ' · YEREL';

  return (
    <BevelBox style={styles.container} innerStyle={styles.inner}>
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View
            style={[
              styles.crystalFrame,
              { backgroundColor: palette.surfaceAlt, borderColor: palette.bevelDark },
            ]}
          >
            <LowPolyCrystal
              size={30}
              primaryColor={palette.primary}
              lightColor={palette.isDark ? '#A5F0FA' : '#7BA0FF'}
              darkColor={palette.isDark ? '#256B80' : '#1A368A'}
            />
          </View>
          <View>
            <Text style={[styles.title, { color: palette.ink, fontFamily: FONTS.displayBold }]}>
              GÖREV KARTI
            </Text>
            <Text style={[styles.subtitle, { color: palette.inkMuted, fontFamily: FONTS.monoMedium }]}>
              {palette.slotTag}
              {syncSuffix}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <BevelButton
            accessibilityLabel="Temayı değiştir"
            onPress={toggleThemeMode}
            contentStyle={styles.iconBtn}
          >
            <ThemeConsoleIcon size={18} color={palette.ink} />
          </BevelButton>
          <BevelButton
            accessibilityLabel="Sistem ayarları"
            onPress={onOpenSettings}
            contentStyle={styles.iconBtn}
          >
            <SettingsPixelIcon size={18} color={palette.ink} />
          </BevelButton>
        </View>
      </View>

      <View style={styles.memorySection}>
        <View style={styles.memoryHeader}>
          <View style={styles.memoryTitleRow}>
            <MemoryCardIcon size={14} color={palette.inkMuted} />
            <Text style={[styles.memoryLabel, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
              BELLEK BLOĞU
            </Text>
          </View>
          <Text style={[styles.memoryCount, { color: palette.ink, fontFamily: FONTS.monoMedium }]}>
            {stats.activeCount} AKTİF · {stats.completedCount} BİTEN
          </Text>
        </View>

        <BevelBox variant="inset" backgroundColor={palette.surfaceAlt} innerStyle={styles.blocksRow}>
          {Array.from({ length: stats.totalBlocks }).map((_, index) => {
            const isActiveBlock = index < stats.activeBlocks;
            const isCompletedBlock =
              !isActiveBlock && index < stats.activeBlocks + stats.completedBlocks;

            const blockColor = isActiveBlock
              ? palette.primary
              : isCompletedBlock
              ? palette.success
              : 'transparent';

            return (
              <View
                key={index}
                style={[
                  styles.blockCell,
                  {
                    backgroundColor: blockColor,
                    borderColor:
                      isActiveBlock || isCompletedBlock
                        ? palette.bevelOutline
                        : palette.isDark
                        ? palette.bevelLight
                        : palette.bevelDark,
                    opacity: isActiveBlock || isCompletedBlock ? 1 : 0.45,
                  },
                ]}
              />
            );
          })}
        </BevelBox>
      </View>
    </BevelBox>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  inner: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  topRow: {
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
  crystalFrame: {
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
  actions: {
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
  memorySection: {
    gap: 6,
  },
  memoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  memoryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memoryLabel: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  memoryCount: {
    fontSize: 11,
  },
  blocksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    gap: 3,
  },
  blockCell: {
    flex: 1,
    height: 10,
    borderWidth: 1,
  },
});
