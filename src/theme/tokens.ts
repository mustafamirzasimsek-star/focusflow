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
  lilac: {
    primary: '#684398', primaryHover: '#593587', primaryPressed: '#492873',
    primarySoft: '#EBE0F7', onPrimary: '#FFFBFF', primaryBorder: '#9B7DB9', primaryMuted: '#75549C',
  } satisfies BrandAccentTokens,
  peach: {
    primary: '#944638', primaryHover: '#823A2D', primaryPressed: '#713025',
    primarySoft: '#F7DFD4', onPrimary: '#FFF9F5', primaryBorder: '#BC786A', primaryMuted: '#995447',
  } satisfies BrandAccentTokens,
  ultraLight: {
    primary: '#2E508E', primaryHover: '#264579', primaryPressed: '#203968',
    primarySoft: '#E4EDFF', onPrimary: '#FFFFFF', primaryBorder: '#9CB2D4', primaryMuted: '#426197',
  } satisfies BrandAccentTokens,
  ultra: {
    primary: '#A3E3FA', primaryHover: '#C5F4FF', primaryPressed: '#80C8E4',
    primarySoft: '#172B44', onPrimary: '#071321', primaryBorder: '#78A9C1', primaryMuted: '#BBE9FA',
  } satisfies BrandAccentTokens,
  liquid: {
    primary: '#244B8F', primaryHover: '#1B3D7E', primaryPressed: '#153267',
    primarySoft: '#DFEAFC', onPrimary: '#FFFFFF', primaryBorder: '#829FCA', primaryMuted: '#355D99',
  } satisfies BrandAccentTokens,
  rose: {
    primary: '#943F60', primaryHover: '#82334F', primaryPressed: '#702A44',
    primarySoft: '#F5DCE6', onPrimary: '#FFF9FA', primaryBorder: '#B77E93', primaryMuted: '#91506A',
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

const HARDWARE_PALETTES = {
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
    bg: '#15110F',
    bgSecondary: '#1D1713',
    surface: '#261D17',
    surfaceAlt: '#211913',
    surfaceSecondary: '#2C211A',
    surfaceElevated: '#35291F',
    surfaceInteractive: '#3F3024',
    surfacePressed: '#3B2B1E',
    borderSubtle: '#4E3A2B',
    divider: '#3C2D23',
    bevelLight: '#5A4637',
    bevelDark: '#0D0A08',
    bevelOutline: '#493729',
    glowSoft: 'rgba(229, 169, 59, 0.10)',
    ink: '#FAF0E5',
    inkMuted: '#C9B8A6',
    inkSubtle: '#A99A88',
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
    bg: '#101815',
    bgSecondary: '#15201B',
    surface: '#1D2A23',
    surfaceAlt: '#18231D',
    surfaceSecondary: '#24332B',
    surfaceElevated: '#2B3D33',
    surfaceInteractive: '#35483D',
    surfacePressed: '#304235',
    borderSubtle: '#43584A',
    divider: '#35453B',
    bevelLight: '#506659',
    bevelDark: '#0B100D',
    bevelOutline: '#3B5144',
    glowSoft: 'rgba(92, 196, 154, 0.10)',
    ink: '#EBF5EE',
    inkMuted: '#B5C9BD',
    inkSubtle: '#9AAF9F',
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
} satisfies Record<'klasik' | 'bios' | 'amber' | 'sage', Palette>;

export const PALETTES: Record<ThemeMode, Palette> = {
  ...HARDWARE_PALETTES,
  lilac: {
    ...HARDWARE_PALETTES.klasik,
    mode: 'lilac', label: 'Leylak Bulutu', shortTag: 'LEYLAK',
    bg: '#F1ECF9', bgSecondary: '#E9E1F4', surface: '#FAF7FE', surfaceAlt: '#EEE7F8',
    surfaceSecondary: '#F4EEFA', surfaceElevated: '#FFFDFE', surfaceInteractive: '#E7DBF3',
    surfacePressed: '#E7DBF3', borderSubtle: '#D6C7E7', divider: '#E2D5ED',
    bevelLight: '#FFFCFF', bevelDark: '#CCB8E2', bevelOutline: '#C2ABD9',
    glowSoft: 'rgba(104, 67, 152, 0.10)', ink: '#271C34', inkMuted: '#544163', inkSubtle: '#60516D',
    brand: BRAND_ACCENT.lilac, primary: BRAND_ACCENT.lilac.primary,
    primarySoft: BRAND_ACCENT.lilac.primarySoft, primaryText: BRAND_ACCENT.lilac.onPrimary,
    crtLine: 'rgba(39, 28, 52, 0.015)', scrim: 'rgba(39, 28, 52, 0.44)',
  },
  peach: {
    ...HARDWARE_PALETTES.klasik,
    mode: 'peach', label: 'Şeftali Kremi', shortTag: 'ŞEFTALİ',
    bg: '#FCF0E8', bgSecondary: '#F5E3DA', surface: '#FFFAF5', surfaceAlt: '#F8E9E0',
    surfaceSecondary: '#FBEFE7', surfaceElevated: '#FFFDFA', surfaceInteractive: '#F3E0D5',
    surfacePressed: '#F3E0D5', borderSubtle: '#E4C7BA', divider: '#ECD5CA',
    bevelLight: '#FFFCF7', bevelDark: '#DDBEB2', bevelOutline: '#D2ABA0',
    glowSoft: 'rgba(148, 70, 56, 0.09)', ink: '#31211C', inkMuted: '#654C44', inkSubtle: '#6A5249',
    brand: BRAND_ACCENT.peach, primary: BRAND_ACCENT.peach.primary,
    primarySoft: BRAND_ACCENT.peach.primarySoft, primaryText: BRAND_ACCENT.peach.onPrimary,
    crtLine: 'rgba(49, 33, 28, 0.012)', scrim: 'rgba(49, 33, 28, 0.43)',
  },
  rose: {
    ...HARDWARE_PALETTES.klasik,
    mode: 'rose', label: 'Pudra Pembe', shortTag: 'PUDRA',
    bg: '#F9EEF2', bgSecondary: '#F1E0E7', surface: '#FFF9FB', surfaceAlt: '#F8E9EF',
    surfaceSecondary: '#FCF1F5', surfaceElevated: '#FFFDF8', surfaceInteractive: '#F1DDE6',
    surfacePressed: '#EFD9E3', borderSubtle: '#E7C8D5', divider: '#EED5DF',
    bevelLight: '#FFFCF8', bevelDark: '#D9B5C5', bevelOutline: '#CDA5B8',
    glowSoft: 'rgba(148, 63, 96, 0.09)', ink: '#402A34', inkMuted: '#65505A', inkSubtle: '#6C5360',
    brand: BRAND_ACCENT.rose, primary: BRAND_ACCENT.rose.primary,
    primarySoft: BRAND_ACCENT.rose.primarySoft, primaryText: BRAND_ACCENT.rose.onPrimary,
    crtLine: 'rgba(64, 42, 52, 0.012)', scrim: 'rgba(64, 42, 52, 0.43)',
  },
  liquid: {
    ...HARDWARE_PALETTES.klasik,
    mode: 'liquid', label: 'Kristal', shortTag: 'KRİSTAL',
    bg: '#EAF1FA', bgSecondary: '#DEEBF8', surface: '#F8FBFF', surfaceAlt: '#EAF1FA',
    surfaceSecondary: '#EBF4FF', surfaceElevated: '#F7FBFF', surfaceInteractive: '#DDEBF9',
    surfacePressed: '#D7E6F8', borderSubtle: '#ACBFD9', divider: '#D2E0F3',
    bevelLight: '#FFFFFF', bevelDark: '#AAC5E5', bevelOutline: '#8DAACF',
    glowSoft: 'rgba(69, 119, 192, 0.12)', ink: '#101F36', inkMuted: '#21344D', inkSubtle: '#25364D',
    brand: BRAND_ACCENT.liquid, primary: BRAND_ACCENT.liquid.primary,
    primarySoft: BRAND_ACCENT.liquid.primarySoft, primaryText: BRAND_ACCENT.liquid.onPrimary,
    crtLine: 'transparent', scrim: 'rgba(23, 40, 68, 0.29)',
  },
  'ultra-liquid': {
    ...HARDWARE_PALETTES.bios,
    mode: 'ultra-liquid', label: 'Ultra Liquid Glass · Koyu', shortTag: 'ULTRA CAM', isDark: true,
    bg: '#05060A', bgSecondary: '#0F192B', surface: '#172337', surfaceAlt: '#182438',
    surfaceSecondary: '#1C2A42', surfaceElevated: '#23314A', surfaceInteractive: '#273E56',
    surfacePressed: '#294861', borderSubtle: '#607B96', divider: '#48627D',
    bevelLight: '#ACC5DA', bevelDark: '#13263C', bevelOutline: '#7496B5',
    glowSoft: 'rgba(140,208,252,.18)', ink: '#F5FAFF', inkMuted: '#E0ECFC', inkSubtle: '#C6D8F1',
    brand: BRAND_ACCENT.ultra, primary: BRAND_ACCENT.ultra.primary,
    primarySoft: BRAND_ACCENT.ultra.primarySoft, primaryText: BRAND_ACCENT.ultra.onPrimary,
    success: '#99F1CE', successSoft: '#153A34', warning: '#FFDB98', warningSoft: '#3A2C20',
    danger: '#FFB7C7', dangerSoft: '#432438', violet: '#D7BEFF', violetSoft: '#30254A',
    crtLine: 'transparent', scrim: 'rgba(3,6,15,.78)',
  },
  'ultra-liquid-light': {
    ...HARDWARE_PALETTES.klasik,
    mode: 'ultra-liquid-light', label: 'Ultra Liquid Glass · Açık', shortTag: 'ULTRA CAM', isDark: false,
    bg: '#EDF4FC', bgSecondary: '#DFEAF8', surface: '#F6FAFF', surfaceAlt: '#E8F0FB',
    surfaceSecondary: '#EAF2FE', surfaceElevated: '#F8FBFF', surfaceInteractive: '#DEEAF9',
    surfacePressed: '#D8E5F7', borderSubtle: '#AABEDB', divider: '#C9D8ED',
    bevelLight: '#FFFFFF', bevelDark: '#A7BBD7', bevelOutline: '#8BA6CD',
    glowSoft: 'rgba(90,139,211,.16)', ink: '#14233D', inkMuted: '#364764', inkSubtle: '#394A67',
    brand: BRAND_ACCENT.ultraLight, primary: BRAND_ACCENT.ultraLight.primary,
    primarySoft: BRAND_ACCENT.ultraLight.primarySoft, primaryText: BRAND_ACCENT.ultraLight.onPrimary,
    crtLine: 'transparent', scrim: 'rgba(32,49,82,.38)',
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

/** Minimum interactive target; glyphs remain intentionally smaller. */
export const MIN_TOUCH_TARGET = 44;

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

const HARDWARE_SHADOWS = {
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
export const THEME_SHADOWS: Record<ThemeMode, ShadowPresets> = {
  ...HARDWARE_SHADOWS, lilac: HARDWARE_SHADOWS.klasik, peach: HARDWARE_SHADOWS.klasik, rose: HARDWARE_SHADOWS.klasik, liquid: HARDWARE_SHADOWS.klasik, 'ultra-liquid': HARDWARE_SHADOWS.bios, 'ultra-liquid-light': HARDWARE_SHADOWS.klasik,
};
