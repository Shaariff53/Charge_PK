import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, View, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import type { space as Space } from '../tokens';

type Gap = keyof typeof Space;

export interface StackProps extends ViewProps {
  gap?: Gap;
  /** Row instead of column. */
  row?: boolean;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  wrap?: boolean;
  flex?: number;
  padding?: Gap;
  paddingH?: Gap;
  paddingV?: Gap;
}

/** Flex container with token-based gaps, so spacing stays on the 4-pt grid. */
export function Stack({ gap = 'none', row, align, justify, wrap, flex, padding, paddingH, paddingV, style, ...rest }: StackProps) {
  const t = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          flexDirection: row ? 'row' : 'column',
          gap: t.space[gap],
          alignItems: align ?? (row ? 'center' : undefined),
          justifyContent: justify,
          flexWrap: wrap ? 'wrap' : undefined,
          flex,
          padding: padding ? t.space[padding] : undefined,
          paddingHorizontal: paddingH ? t.space[paddingH] : undefined,
          paddingVertical: paddingV ? t.space[paddingV] : undefined,
        },
        style,
      ]}
    />
  );
}

export function Row(props: Omit<StackProps, 'row'>) {
  return <Stack row {...props} />;
}

/** Pushes siblings apart inside a Row or Stack. */
export function Spacer({ size }: { size?: Gap }) {
  const t = useTheme();
  return size ? <View style={{ width: t.space[size], height: t.space[size] }} /> : <View style={{ flex: 1 }} />;
}

export function Divider({ inset = 0, vertical }: { inset?: number; vertical?: boolean }) {
  const t = useTheme();
  return vertical ? (
    <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: t.colors.border }} />
  ) : (
    <View style={{ height: 1, marginLeft: inset, backgroundColor: t.colors.border }} />
  );
}

/** True when the user asked the OS to reduce motion. Animations should then be instant. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => mounted && setReduced(v))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

/**
 * A function with a stable identity that always runs the latest `fn`, so a long-lived listener
 * (such as a PanResponder created once) sees current props and state. Call it only from event
 * handlers or effects, never during render.
 */
export function useLatestCallback<Args extends unknown[], R>(fn: (...args: Args) => R): (...args: Args) => R {
  const latest = useRef(fn);
  useLayoutEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: Args) => latest.current(...args), []);
}
