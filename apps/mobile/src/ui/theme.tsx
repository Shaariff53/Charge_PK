import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { useAppStore } from '@/store/appStore';
import {
  fontFamilies,
  iconSize,
  layout,
  motion,
  palettes,
  radius,
  space,
  touchTarget,
  typeScale,
  URDU_LINE_HEIGHT_FACTOR,
  type ColorScheme,
  type FontWeightName,
  type Palette,
  type TextVariant,
} from './tokens';

export interface Theme {
  scheme: ColorScheme;
  isDark: boolean;
  /** Urdu uses Nastaliq fonts and taller lines. */
  isUrdu: boolean;
  colors: Palette;
  space: typeof space;
  radius: typeof radius;
  iconSize: typeof iconSize;
  motion: typeof motion;
  layout: typeof layout;
  touchTarget: number;
  /** Ready-made text styles for each variant (font family, size, line height, spacing). */
  text: Record<TextVariant, TextStyle>;
  font: (weight: FontWeightName) => string;
  /** Shadow for raised surfaces. In dark mode, depth comes from lighter surfaces and borders instead. */
  elevation: (level: 1 | 2 | 3) => ViewStyle;
}

function buildTheme(scheme: ColorScheme, isUrdu: boolean): Theme {
  const colors = palettes[scheme];
  const families = isUrdu ? fontFamilies.urdu : fontFamilies.latin;
  const font = (weight: FontWeightName) => families[weight];

  const text = Object.fromEntries(
    (Object.keys(typeScale) as TextVariant[]).map((variant) => {
      const spec = typeScale[variant];
      const style: TextStyle = {
        fontFamily: font(spec.weight),
        fontSize: spec.size,
        lineHeight: isUrdu ? Math.round(spec.size * URDU_LINE_HEIGHT_FACTOR) : spec.lineHeight,
        letterSpacing: isUrdu ? 0 : spec.letterSpacing ?? 0,
        ...(spec.uppercase && !isUrdu ? { textTransform: 'uppercase' as const } : {}),
      };
      return [variant, style];
    })
  ) as Record<TextVariant, TextStyle>;

  const elevation = (level: 1 | 2 | 3): ViewStyle => {
    if (scheme === 'dark') return {};
    const spec = { 1: [1, 3, 0.06, 1], 2: [4, 12, 0.08, 4], 3: [10, 28, 0.14, 10] }[level];
    return {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: spec[0]! },
      shadowRadius: spec[1]!,
      shadowOpacity: spec[2]!,
      elevation: spec[3]!,
    };
  };

  return {
    scheme,
    isDark: scheme === 'dark',
    isUrdu,
    colors,
    space,
    radius,
    iconSize,
    motion,
    layout,
    touchTarget,
    text,
    font,
    elevation,
  };
}

const ThemeContext = createContext<Theme>(buildTheme('light', false));

/** Resolves the user's theme choice (system / light / dark) and language into a theme. */
export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const preference = useAppStore((s) => s.themePreference);
  const language = useAppStore((s) => s.language);
  const system = useColorScheme();
  const scheme: ColorScheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const theme = useMemo(() => buildTheme(scheme, language === 'ur'), [scheme, language]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

/**
 * Theme-aware styles. Define once at module level, call the returned hook in the component:
 *
 *   const useStyles = makeStyles((t) => ({ card: { backgroundColor: t.colors.surface } }));
 *   function MyCard() { const styles = useStyles(); ... }
 */
export function makeStyles<T extends NamedStyles<T>>(factory: (theme: Theme) => T): () => T {
  return function useStyles() {
    const theme = useTheme();
    return useMemo(() => StyleSheet.create(factory(theme)), [theme]);
  };
}
