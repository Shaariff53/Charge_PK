import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type PanResponderGestureState,
} from 'react-native';
import { makeStyles, useLatestCallback, useReducedMotion, useTheme } from '@/ui';

const NATIVE = Platform.OS !== 'web';

export interface MapSheetProps {
  /** Height of the area the sheet lives in. */
  areaHeight: number;
  /** Gap between the top of the area and the top of the open sheet (keeps the search bar visible). */
  topOffset: number;
  /** Height that stays visible when the sheet is collapsed. */
  peekHeight: number;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  /** Vertical position of the sheet, owned by the parent so it can fade the map controls. 0 = open. */
  translateY: Animated.Value;
  /** Always-visible top of the sheet, under the grab handle. Dragging it moves the sheet. */
  header: React.ReactNode;
  onHeaderLayout?: (height: number) => void;
  children: React.ReactNode;
}

/**
 * A bottom sheet over the map that snaps between collapsed and open. Drag the handle or header
 * (or the list when collapsed, or the list from its top when open), or tap the handle.
 * Works with touch and mouse.
 */
export function MapSheet({ areaHeight, topOffset, peekHeight, expanded, onExpandedChange, translateY, header, onHeaderLayout, children }: MapSheetProps) {
  const t = useTheme();
  const styles = useStyles();
  const reduced = useReducedMotion();
  const fullHeight = Math.max(peekHeight, areaHeight - topOffset);
  const range = Math.max(0, fullHeight - peekHeight);

  // Drag bookkeeping, written and read only by the gesture and scroll handlers.
  const drag = useRef({ start: 0, scrollY: 0 });
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const snap = (open: boolean) => {
    Animated.timing(translateY, {
      toValue: open ? 0 : range,
      duration: reduced ? 0 : t.motion.slow,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start();
  };

  useEffect(() => {
    snap(expanded);
    if (!expanded) scrollRef.current?.scrollTo({ y: 0, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded, range]);

  // The responders are created once; these handlers always see the latest props.
  const clamp = (v: number) => Math.max(0, Math.min(range, v));
  const onGrant = useLatestCallback(() => {
    translateY.stopAnimation((v) => {
      drag.current.start = v;
    });
  });
  const onMove = useLatestCallback((_: GestureResponderEvent, g: PanResponderGestureState) => {
    translateY.setValue(clamp(drag.current.start + g.dy));
  });
  const onRelease = useLatestCallback((_: GestureResponderEvent, g: PanResponderGestureState) => {
    const v = clamp(drag.current.start + g.dy);
    const open = g.vy < -0.35 ? true : g.vy > 0.35 ? false : v < range / 2;
    if (open === expanded) snap(open);
    else onExpandedChange(open);
  });
  const onTerminate = useLatestCallback(() => snap(expanded));
  // The list takes over the drag when collapsed, or when open and pulled down from its top.
  const bodyCanDrag = useLatestCallback((g: PanResponderGestureState) => !expanded || (drag.current.scrollY <= 0 && g.dy > 0));

  const [responders] = useState(() => {
    const handlers = {
      onPanResponderGrant: onGrant,
      onPanResponderMove: onMove,
      onPanResponderRelease: onRelease,
      onPanResponderTerminate: onTerminate,
      onPanResponderTerminationRequest: () => false,
    };
    const vertical = (g: { dx: number; dy: number }) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx);
    return {
      header: PanResponder.create({ ...handlers, onMoveShouldSetPanResponderCapture: (_, g) => vertical(g) }),
      body: PanResponder.create({ ...handlers, onMoveShouldSetPanResponderCapture: (_, g) => vertical(g) && bodyCanDrag(g) }),
    };
  });

  return (
    <Animated.View style={[styles.sheet, { top: topOffset, height: fullHeight, transform: [{ translateY }] }]}>
      <View {...responders.header.panHandlers} onLayout={(e: LayoutChangeEvent) => onHeaderLayout?.(e.nativeEvent.layout.height)}>
        <Pressable
          onPress={() => onExpandedChange(!expanded)}
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Show the map' : 'Show the list of chargers'}
          accessibilityState={{ expanded }}
          style={styles.handleArea}
        >
          <View style={styles.handle} />
        </Pressable>
        {header}
      </View>
      <View style={styles.body} {...responders.body.panHandlers}>
        <ScrollView
          ref={scrollRef}
          scrollEnabled={expanded}
          showsVerticalScrollIndicator={expanded}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={(e) => {
            drag.current.scrollY = e.nativeEvent.contentOffset.y;
          }}
          contentContainerStyle={styles.content}
        >
          {children}
        </ScrollView>
      </View>
    </Animated.View>
  );
}

const useStyles = makeStyles((t) => ({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: t.colors.surfaceRaised,
    borderTopLeftRadius: t.radius.xl,
    borderTopRightRadius: t.radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: t.colors.border,
    ...t.elevation(3),
  },
  handleArea: { alignItems: 'center', justifyContent: 'center', height: 28, ...({ cursor: 'grab' } as object) },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: t.colors.borderStrong },
  body: { flex: 1 },
  content: { paddingHorizontal: t.space.lg, paddingBottom: t.space.xxl, gap: t.space.md },
}));
