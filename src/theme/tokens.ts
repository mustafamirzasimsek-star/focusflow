import type { ThemeMode } from '@/types/todo';

export interface Palette {
  mode: ThemeMode;
  label: string;
  slotTag: string;
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  surfacePressed: string;
  bevelLight: string;
  bevelDark: string;
  bevelOutline: string;
  ink: string;
  inkMuted: string;
  inkSubtle: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  violet: string;
  violetSoft: string;
  crtLine: string;
}

export const PALETTES: Record<ThemeMode, Palette> = {
  klasik: {
    mode: 'klasik',
    label: 'Klasik Gri',
    slotTag: 'SLOT-A // KASA',
    isDark: false,
    bg: '#D8D5CD',
    surface: '#EAE8E1',
    surfaceAlt: '#CCC8BD',
    surfacePressed: '#C1BDB1',
    bevelLight: '#FAF9F5',
    bevelDark: '#8E897E',
    bevelOutline: '#5C584F',
    ink: '#202430',
    inkMuted: '#565B68',
    inkSubtle: '#7A7E8A',
    primary: '#2B54C7',
    primarySoft: '#DCE4FA',
    primaryText: '#FFFFFF',
    success: '#1F9669',
    successSoft: '#D3EFE4',
    warning: '#C57D18',
    warningSoft: '#F6E8CE',
    danger: '#C94452',
    dangerSoft: '#F8DADD',
    violet: '#764FC0',
    violetSoft: '#E8E0F7',
    crtLine: 'rgba(32, 36, 48, 0.032)',
  },
  bios: {
    mode: 'bios',
    label: 'Gece BIOS',
    slotTag: 'SLOT-B // BIOS',
    isDark: true,
    bg: '#131826',
    surface: '#1C2337',
    surfaceAlt: '#0F1320',
    surfacePressed: '#252F49',
    bevelLight: '#37446B',
    bevelDark: '#090C14',
    bevelOutline: '#06080E',
    ink: '#E8ECF6',
    inkMuted: '#99A5C2',
    inkSubtle: '#6E7A99',
    primary: '#5ED6E8',
    primarySoft: '#193645',
    primaryText: '#0C141C',
    success: '#49D194',
    successSoft: '#153629',
    warning: '#F0B44A',
    warningSoft: '#382A14',
    danger: '#EE6A78',
    dangerSoft: '#3B1B23',
    violet: '#AF8DF2',
    violetSoft: '#292140',
    crtLine: 'rgba(255, 255, 255, 0.034)',
  },
};

export const FONTS = {
  display: 'PixelifySans_500Medium',
  displayBold: 'PixelifySans_700Bold',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
  monoSemiBold: 'IBMPlexMono_600SemiBold',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
} as const;
