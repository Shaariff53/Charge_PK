import React, { useEffect, useState } from 'react';
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type PanResponderGestureState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '../theme';
import { IconButton } from './IconButton';
import { useLatestCallback, useReducedMotion } from './Layout';
import { Text } from './Text';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** Short line under the title. */
  subtitle?: string;
  children: React.ReactNode;
  /** Pinned under the content, e.g. the primary action. */
  footer?: React.ReactNode;
  /** Wrap content in a ScrollView (default true). */
  scroll?: boolean;
  /** Allow closing by tapping the backdrop or dragging down (default true). */
  dismissible?: boolean;
}

/**
 * Bottom sheet for choices, forms and details. Drag the handle down, tap outside, press the
 * close button or the Android back button to close. Works on iOS, Android and web.
 */
export function Sheet({ visible, onClose, title, subtitle, children, footer, scroll = true, dismissible = true }: SheetProps) {
  const t = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const height = Dimensions.get('window').height;
  const translateY = useState(() => new Animated.Value(height))[0];
  const scrim = useState(() => new Animated.Value(0))[0];

  // Mount as soon as the sheet is asked to open; unmount only after the closing animation.
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(translateY, { toValue: 0, duration: reduced ? 0 : t.motion.slow, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(scrim, { toValue: 1, duration: reduced ? 0 : t.motion.base, useNativeDriver: Platform.OS !== 'web' }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(translateY, { toValue: height, duration: reduced ? 0 : t.motion.base, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(scrim, { toValue: 0, duration: reduced ? 0 : t.motion.fast, useNativeDriver: Platform.OS !== 'web' }),
      ]).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // The drag responder is created once; these always see the latest props.
  const canDrag = useLatestCallback((g: PanResponderGestureState) => dismissible && g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx));
  const onDragEnd = useLatestCallback((g: PanResponderGestureState) => {
    if (g.dy > 120 || g.vy > 1.2) onClose();
    else Animated.spring(translateY, { toValue: 0, useNativeDriver: Platform.OS !== 'web', bounciness: 4 }).start();
  });
  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => canDrag(g),
      onPanResponderMove: (_, g) => translateY.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => onDragEnd(g),
    })
  );

  if (!mounted) return null;

  const body = scroll ? (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={styles.content}>{children}</View>
  );

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={dismissible ? onClose : undefined}>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.scrim, opacity: scrim }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={dismissible ? onClose : undefined}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, t.space.lg), transform: [{ translateY }] }]}
        >
          <View {...pan.panHandlers} style={styles.handleArea}>
            <View style={styles.handle} />
          </View>
          {title ? (
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text variant="title3" accessibilityRole="header">
                  {title}
                </Text>
                {subtitle ? (
                  <Text variant="footnote" tone="secondary">
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <IconButton icon="close" accessibilityLabel="Close" variant="tonal" size={36} onPress={onClose} />
            </View>
          ) : null}
          {body}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((t) => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '92%',
    width: '100%',
    maxWidth: t.layout.maxContentWidth + 80,
    alignSelf: 'center',
    backgroundColor: t.colors.surfaceRaised,
    borderTopLeftRadius: t.radius.xl,
    borderTopRightRadius: t.radius.xl,
    ...t.elevation(3),
  },
  handleArea: { alignItems: 'center', paddingTop: t.space.sm, paddingBottom: t.space.xs, minHeight: 24 },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: t.colors.borderStrong },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingHorizontal: t.space.xl,
    paddingBottom: t.space.md,
  },
  headerText: { flex: 1, gap: t.space.xxs },
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: t.space.xl, paddingBottom: t.space.lg, gap: t.space.lg },
  footer: {
    paddingHorizontal: t.space.xl,
    paddingTop: t.space.md,
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
    gap: t.space.sm,
  },
}));
