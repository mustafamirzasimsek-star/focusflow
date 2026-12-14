import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import type { ThemeMode } from '@/types/todo';

export interface BrandAccentTokens {
  primary: string;
  primaryHover: string;
  primaryPressed: string;
  primarySoft: string;
  onPrimary: string;
  primaryBorder: string;
  primaryMuted: string;
}

/**
 * Butino özgün marka aksanı — Cobalt (#2C5CE6) temel alınarak açık/koyu temalarda
 * WCAG AA kontrastına göre rafine edilmiş tekil aksan paleti.
 */
export const BRAND_ACCENT = {
  base: '#2C5CE6',
  light: {
    primary: '#2C5CE6',
    primaryHover: '#234DCA',
    primaryPressed: '#1C40AE',
    primarySoft: '#E6ECFD',
    onPrimary: '#F7F9FF',
    primaryBorder: '#A6BDF7',
    primaryMuted: '#4A6FD1',
  } satisfies BrandAccentTokens,
  dark: {
    primary: '#638CF4',
    primaryHover: '#779BF6',
    primaryPressed: '#4C76E8',
    primarySoft: '#1B253A',
    onPrimary: '#0E1218',
    primaryBorder: '#324878',
    primaryMuted: '#89A8F6',
  } satisfies BrandAccentTokens,
  amber: {
    primary: '#E5A93B',
    primaryHover: '#EDB857',
    primaryPressed: '#C99028',
    primarySoft: '#2E2516',
    onPrimary: '#14110C',
    primaryBorder: '#695023',
    primaryMuted: '#EBC273',
  } satisfies BrandAccentTokens,
  sage: {
    primary: '#5CC49A',
    primaryHover: '#72CFA9',
    primaryPressed: '#44A87F',
    primarySoft: '#172C23',
    onPrimary: '#0D1511',
    primaryBorder: '#2D614B',
    primaryMuted: '#86D6B5',
  } satisfies BrandAccentTokens,
} as const;

export interface Palette {
  mode: ThemeMode;
  label: string;
  shortTag: string;
  isDark: boolean;
  // Yüzey hiyerarşisi (Layer 0 -> Layer 5)
  bg: string;
  bgSecondary: string;
  surface: string;
  surfaceAlt: string;
  surfaceSecondary: string;
  surfaceElevated: string;
  surfaceInteractive: string;
  surfacePressed: string;
  // Çerçeve ve ayırıcılar
  borderSubtle: string;
  divider: string;
  bevelLight: string;
  bevelDark: string;
  bevelOutline: string;
  glowSoft: string;
  // Tipografi hiyerarşisi
  ink: string;
  inkMuted: string;
  inkSubtle: string;
  // Yapılandırılmış marka aksanı + geriye dönük uyumlu kısa yollar
  brand: BrandAccentTokens;
  primary: string;
  primarySoft: string;
  primaryText: string;
  // Sakin, doğal anlamsal renkler
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  violet: string;
  violetSoft: string;
  // Ultra hafif doku katmanı ve modal arka plan örtüsü
  crtLine: string;
  scrim: string;
}

export const PALETTES: Record<ThemeMode, Palette> = {
  klasik: {
    mode: 'klasik',
    label: 'Fildişi Açık',
    shortTag: 'AÇIK',
    isDark: false,
    bg: '#F1EFEA',
    bgSecondary: '#E7E4DC',
    surface: '#FAF9F6',
    surfaceAlt: '#EAE7DF',
    surfaceSecondary: '#F3F1EB',
    surfaceElevated: '#FFFFFF',
    surfaceInteractive: '#E1DDD4',
    surfacePressed: '#E1DDD4',
    borderSubtle: '#D4D0C6',
    divider: '#E0DCD3',
    bevelLight: '#FFFFFF',
    bevelDark: '#CCC7BC',
    bevelOutline: '#C8C3B8',
    glowSoft: 'rgba(44, 92, 230, 0.08)',
    ink: '#1A1D21',
    inkMuted: '#4C525A',
    inkSubtle: '#5F666F',
    brand: BRAND_ACCENT.light,
    primary: BRAND_ACCENT.light.primary,
    primarySoft: BRAND_ACCENT.light.primarySoft,
    primaryText: BRAND_ACCENT.light.onPrimary,
    success: '#1B7F5A',
    successSoft: '#DFF2EA',
    warning: '#A66312',
    warningSoft: '#F7EBD6',
    danger: '#C4384B',
    dangerSoft: '#F9DFE3',
    violet: '#5D4EB5',
    violetSoft: '#ECE9FA',
    crtLine: 'rgba(26, 29, 33, 0.015)',
    scrim: 'rgba(26, 29, 33, 0.44)',
  },
  bios: {
    mode: 'bios',
    label: 'Grafit Gece',
    shortTag: 'GRAFİT',
    isDark: true,
    bg: '#111315',
    bgSecondary: '#171A1D',
    surface: '#1D2226',
    surfaceAlt: '#171A1D',
    surfaceSecondary: '#23292E',
    surfaceElevated: '#292F34',
    surfaceInteractive: '#30373D',
    surfacePressed: '#30373D',
    borderSubtle: '#30373C',
    divider: '#292F34',
    bevelLight: '#363E45',
    bevelDark: '#0B0D0F',
    bevelOutline: '#2D343A',
    glowSoft: 'rgba(99, 140, 244, 0.10)',
    ink: '#F0F0EC',
    inkMuted: '#ADB3B5',
    inkSubtle: '#8E979C',
    brand: BRAND_ACCENT.dark,
    primary: BRAND_ACCENT.dark.primary,
    primarySoft: BRAND_ACCENT.dark.primarySoft,
    primaryText: BRAND_ACCENT.dark.onPrimary,
    success: '#4CC38A',
    successSoft: '#172E24',
    warning: '#E2AC54',
    warningSoft: '#302719',
    danger: '#E46E7B',
    dangerSoft: '#341D22',
    violet: '#9A8FF0',
    violetSoft: '#24223A',
    crtLine: 'rgba(240, 240, 236, 0.014)',
    scrim: 'rgba(6, 7, 9, 0.72)',
  },
  amber: {
    mode: 'amber',
    label: 'Obsidyen Kehribar',
    shortTag: 'KEHRİBAR',
    isDark: true,
    bg: '#121110',
    bgSecondary: '#181614',
    surface: '#1E1C1A',
    surfaceAlt: '#181614',
    surfaceSecondary: '#25221F',
    surfaceElevated: '#2C2824',
    surfaceInteractive: '#342F2A',
    surfacePressed: '#342F2A',
    borderSubtle: '#38322C',
    divider: '#2C2824',
    bevelLight: '#423B34',
    bevelDark: '#0B0A09',
    bevelOutline: '#332E28',
    glowSoft: 'rgba(229, 169, 59, 0.10)',
    ink: '#F2EFE9',
    inkMuted: '#B5AFA6',
    inkSubtle: '#958E85',
    brand: BRAND_ACCENT.amber,
    primary: BRAND_ACCENT.amber.primary,
    primarySoft: BRAND_ACCENT.amber.primarySoft,
    primaryText: BRAND_ACCENT.amber.onPrimary,
    success: '#55C48F',
    successSoft: '#192D23',
    warning: '#E5A93B',
    warningSoft: '#2E2516',
    danger: '#E6737F',
    dangerSoft: '#351D21',
    violet: '#A99CE8',
    violetSoft: '#262339',
    crtLine: 'rgba(242, 239, 233, 0.014)',
    scrim: 'rgba(8, 7, 6, 0.74)',
  },
  sage: {
    mode: 'sage',
    label: 'Stüdyo Adaçayı',
    shortTag: 'ADAÇAYI',
    isDark: true,
    bg: '#111614',
    bgSecondary: '#161C19',
    surface: '#1C2420',
    surfaceAlt: '#161C19',
    surfaceSecondary: '#222C27',
    surfaceElevated: '#29342F',
    surfaceInteractive: '#313E38',
    surfacePressed: '#313E38',
    borderSubtle: '#33413B',
    divider: '#29342F',
    bevelLight: '#3C4D45',
    bevelDark: '#0A0D0C',
    bevelOutline: '#2E3B35',
    glowSoft: 'rgba(92, 196, 154, 0.10)',
    ink: '#EEF2F0',
    inkMuted: '#A8B6AF',
    inkSubtle: '#8C9E95',
    brand: BRAND_ACCENT.sage,
    primary: BRAND_ACCENT.sage.primary,
    primarySoft: BRAND_ACCENT.sage.primarySoft,
    primaryText: BRAND_ACCENT.sage.onPrimary,
    success: '#5CC49A',
    successSoft: '#172C23',
    warning: '#E2B45A',
    warningSoft: '#2F2718',
    danger: '#E57582',
    dangerSoft: '#341E22',
    violet: '#9F96EB',
    violetSoft: '#23233A',
    crtLine: 'rgba(238, 242, 240, 0.014)',
    scrim: 'rgba(6, 9, 8, 0.74)',
  },
};

const UI_SANS_REGULAR =
  Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }) ?? 'System';

const UI_SANS_MEDIUM =
  Platform.select({
    ios: 'System',
    android: 'sans-serif-medium',
    default: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  }) ?? 'System';

export const FONTS = {
  display: 'PixelifySans_500Medium',
  displayBold: 'PixelifySans_700Bold',
  ui: UI_SANS_REGULAR,
  uiMedium: UI_SANS_MEDIUM,
  uiSemiBold: UI_SANS_MEDIUM,
  uiBold: UI_SANS_REGULAR,
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
  monoSemiBold: 'IBMPlexMono_600SemiBold',
  monoBold: 'IBMPlexMono_700Bold',
  numeric: 'IBMPlexMono_600SemiBold',
  numericBold: 'IBMPlexMono_700Bold',
} as const;

export const NUMERIC_TEXT_STYLE: Pick<TextStyle, 'fontVariant'> = {
  fontVariant: ['tabular-nums'],
};

export const TYPE_SCALE = {
  caption: { fontSize: 11, lineHeight: 15 },
  meta: { fontSize: 12, lineHeight: 16 },
  body: { fontSize: 13, lineHeight: 19 },
  label: { fontSize: 13, lineHeight: 17 },
  title: { fontSize: 16, lineHeight: 21 },
  heading: { fontSize: 21, lineHeight: 25 },
  stat: { fontSize: 24, lineHeight: 28 },
  clock: { fontSize: 48, lineHeight: 54 },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADIUS = {
  sm: 4,
  md: 7,
  lg: 12,
} as const;

export interface ShadowPresets {
  card: ViewStyle;
  elevated: ViewStyle;
  floating: ViewStyle;
}

function createShadow(
  ios: Pick<ViewStyle, 'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius'>,
  androidElevation: number,
  webBoxShadow: string
): ViewStyle {
  return (
    Platform.select<ViewStyle>({
      web: {
        boxShadow: webBoxShadow,
      },
      android: {
        elevation: androidElevation,
        shadowColor: ios.shadowColor,
      },
      default: {
        ...ios,
      },
    }) ?? {}
  );
}

/**
 * Grafit Premium & Sıcak Fildişi yüzeyler için abartısız, rafine derinlik katmanları.
 */
export const SHADOWS: ShadowPresets = {
  card: createShadow(
    {
      shadowColor: '#0B0D0F',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
    },
    1,
    '0px 1px 3px rgba(11, 13, 15, 0.10)'
  ),
  elevated: createShadow(
    {
      shadowColor: '#0B0D0F',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18,
      shadowRadius: 10,
    },
    4,
    '0px 4px 12px rgba(11, 13, 15, 0.18)'
  ),
  floating: createShadow(
    {
      shadowColor: '#060708',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.28,
      shadowRadius: 22,
    },
    8,
    '0px 12px 28px rgba(6, 7, 8, 0.28)'
  ),
};

export const THEME_SHADOWS: Record<ThemeMode, ShadowPresets> = {
  klasik: {
    card: createShadow(
      {
        shadowColor: '#1A1D21',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
      },
      1,
      '0px 1px 3px rgba(26, 29, 33, 0.06), 0px 1px 1px rgba(26, 29, 33, 0.03)'
    ),
    elevated: createShadow(
      {
        shadowColor: '#1A1D21',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
      },
      3,
      '0px 4px 12px rgba(26, 29, 33, 0.09)'
    ),
    floating: createShadow(
      {
        shadowColor: '#14171A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.16,
        shadowRadius: 24,
      },
      6,
      '0px 12px 28px rgba(20, 23, 26, 0.16)'
    ),
  },
  bios: {
    card: createShadow(
      {
        shadowColor: '#050607',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.34,
        shadowRadius: 4,
      },
      2,
      '0px 2px 6px rgba(5, 6, 7, 0.36)'
    ),
    elevated: createShadow(
      {
        shadowColor: '#030405',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.44,
        shadowRadius: 14,
      },
      5,
      '0px 6px 16px rgba(3, 4, 5, 0.46)'
    ),
    floating: createShadow(
      {
        shadowColor: '#020203',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.56,
        shadowRadius: 28,
      },
      10,
      '0px 14px 32px rgba(2, 2, 3, 0.60)'
    ),
  },
  amber: {
    card: createShadow(
      {
        shadowColor: '#060504',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.36,
        shadowRadius: 4,
      },
      2,
      '0px 2px 6px rgba(6, 5, 4, 0.38)'
    ),
    elevated: createShadow(
      {
        shadowColor: '#040302',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.46,
        shadowRadius: 14,
      },
      5,
      '0px 6px 16px rgba(4, 3, 2, 0.48)'
    ),
    floating: createShadow(
      {
        shadowColor: '#030201',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.58,
        shadowRadius: 28,
      },
      10,
      '0px 14px 32px rgba(3, 2, 1, 0.62)'
    ),
  },
  sage: {
    card: createShadow(
      {
        shadowColor: '#040605',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.36,
        shadowRadius: 4,
      },
      2,
      '0px 2px 6px rgba(4, 6, 5, 0.38)'
    ),
    elevated: createShadow(
      {
        shadowColor: '#030504',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.46,
        shadowRadius: 14,
      },
      5,
      '0px 6px 16px rgba(3, 5, 4, 0.48)'
    ),
    floating: createShadow(
      {
        shadowColor: '#020403',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.58,
        shadowRadius: 28,
      },
      10,
      '0px 14px 32px rgba(2, 4, 3, 0.62)'
    ),
  },
};
