/**
 * Charge.pk design tokens: the single source of truth for colour, type, spacing and motion.
 *
 * Direction: "Clean electric" (UI/UX Pro Max, EV/Charging profile): minimal surfaces,
 * electric cyan for action, eco green for "available / clean energy", amber for solar.
 *
 * Contrast: every text/background pair below meets WCAG AA (4.5:1) in its theme.
 * Never use raw hex values in screens: always go through theme.colors.
 */

export type ColorScheme = 'light' | 'dark';

export interface Palette {
  /** App background behind everything. */
  background: string;
  /** Cards, sheets, inputs. */
  surface: string;
  /** Raised surfaces: sheets, menus, the active map card. */
  surfaceRaised: string;
  /** Quiet fills: input backgrounds, chips, skeletons, table stripes. */
  surfaceMuted: string;
  /** Pressed state overlay for rows and cards. */
  pressed: string;

  text: string;
  textSecondary: string;
  textTertiary: string;
  textOnPrimary: string;
  textOnDark: string;

  border: string;
  borderStrong: string;

  /** Primary action: buttons, links, selected states, focus. */
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  primarySoftText: string;
  /** Bright brand cyan for map pins, illustrations and highlights (not for text). */
  brand: string;

  success: string;
  successSoft: string;
  successSolid: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  /** Solar / clean-energy amber. */
  solar: string;
  solarSoft: string;

  /** Translucent layer behind dialogs and sheets. */
  scrim: string;
  /** Colour used for shadows in this theme. */
  shadow: string;

  /** Third-party payment brand colours (only for small marks next to their names). */
  jazzcash: string;
  easypaisa: string;
  raast: string;
}

const light: Palette = {
  background: '#F6F8FA',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  surfaceMuted: '#EEF3F6',
  pressed: 'rgba(15, 23, 42, 0.06)',

  text: '#0F172A',
  textSecondary: '#475569',
  textTertiary: '#5E6E82',
  textOnPrimary: '#FFFFFF',
  textOnDark: '#FFFFFF',

  border: '#E2E8F0',
  /** Outlines of inputs and controls: at least 3:1 against surfaces (WCAG non-text contrast). */
  borderStrong: '#7F8FA1',

  primary: '#0E7490',
  primaryPressed: '#155E75',
  primarySoft: '#E6F7FB',
  primarySoftText: '#0E5A70',
  brand: '#06B6D4',

  success: '#15803D',
  successSoft: '#ECFDF3',
  successSolid: '#16A34A',
  warning: '#B45309',
  warningSoft: '#FFF7E6',
  danger: '#B91C1C',
  dangerSoft: '#FEF2F2',
  info: '#1D4ED8',
  infoSoft: '#EFF4FF',
  solar: '#B45309',
  solarSoft: '#FFF4DB',

  scrim: 'rgba(15, 23, 42, 0.45)',
  shadow: '#0F172A',

  jazzcash: '#C8102E',
  easypaisa: '#008A3E',
  raast: '#003366',
};

const dark: Palette = {
  background: '#0A1016',
  surface: '#111A22',
  surfaceRaised: '#17222C',
  surfaceMuted: '#1C2833',
  pressed: 'rgba(255, 255, 255, 0.06)',

  text: '#E8EEF3',
  textSecondary: '#AAB8C4',
  textTertiary: '#8797A6',
  textOnPrimary: '#04212A',
  textOnDark: '#FFFFFF',

  border: '#243240',
  borderStrong: '#5B7182',

  primary: '#22D3EE',
  primaryPressed: '#67E8F9',
  primarySoft: '#0B2A33',
  primarySoftText: '#8DEBF8',
  brand: '#22D3EE',

  success: '#4ADE80',
  successSoft: '#0E2A1B',
  successSolid: '#22C55E',
  warning: '#FBBF24',
  warningSoft: '#2B2210',
  danger: '#F87171',
  dangerSoft: '#2F1415',
  info: '#93B4FF',
  infoSoft: '#142038',
  solar: '#FBBF24',
  solarSoft: '#2B2210',

  scrim: 'rgba(0, 0, 0, 0.6)',
  shadow: '#000000',

  jazzcash: '#FF5A6E',
  easypaisa: '#3DD68C',
  raast: '#7FB2FF',
};

export const palettes: Record<ColorScheme, Palette> = { light, dark };

/** 4-pt spacing scale. Use these names, never raw numbers, for padding, margins and gaps. */
export const space = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
  giant: 56,
} as const;

export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

/** Icon sizes, in points. */
export const iconSize = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

/** Minimum touch target (Android 48dp; also exceeds iOS 44pt). */
export const touchTarget = 48;

/** Animation durations in ms. Exits are faster than entrances. */
export const motion = {
  instant: 90,
  fast: 150,
  base: 220,
  slow: 320,
} as const;

/** Max content width for tablet and desktop web, so phone layouts stay readable. */
export const layout = {
  maxContentWidth: 560,
  maxWideContentWidth: 960,
  screenPadding: 20,
} as const;

export const fontFamilies = {
  latin: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
  },
  urdu: {
    regular: 'NotoNastaliqUrdu_400Regular',
    medium: 'NotoNastaliqUrdu_500Medium',
    semibold: 'NotoNastaliqUrdu_600SemiBold',
    bold: 'NotoNastaliqUrdu_700Bold',
  },
} as const;

export type FontWeightName = keyof typeof fontFamilies.latin;

export type TextVariant =
  | 'display'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'body'
  | 'bodyStrong'
  | 'callout'
  | 'subhead'
  | 'footnote'
  | 'caption'
  | 'label'
  | 'overline'
  | 'numeric';

export interface TextSpec {
  size: number;
  lineHeight: number;
  weight: FontWeightName;
  letterSpacing?: number;
  uppercase?: boolean;
}

/** Type scale. Body text is 16; nothing users must read goes below 12. */
export const typeScale: Record<TextVariant, TextSpec> = {
  display: { size: 32, lineHeight: 38, weight: 'bold', letterSpacing: -0.6 },
  title1: { size: 26, lineHeight: 32, weight: 'bold', letterSpacing: -0.4 },
  title2: { size: 21, lineHeight: 28, weight: 'semibold', letterSpacing: -0.2 },
  title3: { size: 18, lineHeight: 24, weight: 'semibold', letterSpacing: -0.1 },
  body: { size: 16, lineHeight: 24, weight: 'regular' },
  bodyStrong: { size: 16, lineHeight: 24, weight: 'semibold' },
  callout: { size: 15, lineHeight: 22, weight: 'regular' },
  subhead: { size: 14, lineHeight: 20, weight: 'medium' },
  footnote: { size: 13, lineHeight: 18, weight: 'regular' },
  caption: { size: 12, lineHeight: 16, weight: 'medium' },
  label: { size: 14, lineHeight: 20, weight: 'semibold' },
  overline: { size: 12, lineHeight: 16, weight: 'semibold', letterSpacing: 0.6, uppercase: true },
  numeric: { size: 28, lineHeight: 34, weight: 'bold', letterSpacing: -0.5 },
};

/** Nastaliq script needs much taller lines than Latin text to avoid clipping. */
export const URDU_LINE_HEIGHT_FACTOR = 1.9;
