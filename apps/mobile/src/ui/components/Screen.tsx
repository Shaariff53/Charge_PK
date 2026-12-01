import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { router, useNavigation } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '../theme';
import { IconButton } from './IconButton';
import { Text } from './Text';

export interface ScreenProps {
  children: React.ReactNode;
  /** Sticky top area, usually a <TopBar />. */
  header?: React.ReactNode;
  /** Sticky bottom area, usually the primary action. Gets safe-area padding and a divider. */
  footer?: React.ReactNode;
  /** Scrollable content (default true). Set false for maps or custom lists. */
  scroll?: boolean;
  /** Horizontal page padding (default true). */
  padded?: boolean;
  /** Content column width on tablets and desktop web. */
  width?: 'default' | 'wide' | 'full';
  background?: 'background' | 'surface';
  /** Respect the top safe area. Turn off when a full-bleed header/map handles it. */
  safeTop?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/** The frame of every screen: safe areas, background, keyboard handling, centred column. */
export function Screen({
  children,
  header,
  footer,
  scroll = true,
  padded = true,
  width = 'default',
  background = 'background',
  safeTop = true,
  refreshing,
  onRefresh,
  contentStyle,
  testID,
}: ScreenProps) {
  const t = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const maxWidth = width === 'default' ? t.layout.maxContentWidth : width === 'wide' ? t.layout.maxWideContentWidth : undefined;

  const column: StyleProp<ViewStyle> = [
    { width: '100%', maxWidth, alignSelf: 'center' },
    padded && { paddingHorizontal: t.layout.screenPadding },
  ];

  return (
    <SafeAreaView
      testID={testID}
      edges={safeTop ? ['top', 'left', 'right'] : ['left', 'right']}
      style={[styles.root, { backgroundColor: background === 'surface' ? t.colors.surface : t.colors.background }]}
    >
      {header}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: footer ? t.space.xxl : Math.max(insets.bottom, t.space.lg) + t.space.xxl }]}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={t.colors.primary} colors={[t.colors.primary]} /> : undefined}
          >
            <View style={[column, contentStyle]}>{children}</View>
          </ScrollView>
        ) : (
          <View style={[styles.flex, column, contentStyle]}>{children}</View>
        )}
        {footer ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, t.space.lg) }]}>
            <View style={[column, { gap: t.space.sm }]}>{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export interface TopBarProps {
  title?: string;
  subtitle?: string;
  /** Show a back button. A function overrides what it does. Default: shown when there is a screen to go back to. */
  back?: boolean | (() => void);
  /** Icon buttons on the right. */
  actions?: React.ReactNode;
  /** Big page title under the bar (for top-level tab screens). */
  large?: boolean;
  /** No background or divider (e.g. over a hero image). */
  transparent?: boolean;
  /** Match the Screen's content width on tablets and desktop (default 'default'). */
  width?: 'default' | 'wide' | 'full';
}

export function TopBar({ title, subtitle, back, actions, large, transparent, width = 'default' }: TopBarProps) {
  const t = useTheme();
  const styles = useStyles();
  const navigation = useNavigation();
  // Re-check on focus: on a screen's first render the history may not include it yet.
  const [historyBack, setHistoryBack] = useState(() => navigation.canGoBack());
  useEffect(() => {
    const update = () => setHistoryBack(navigation.canGoBack());
    update();
    return navigation.addListener('focus', update);
  }, [navigation]);
  const canBack = typeof back === 'function' || (back ?? historyBack);
  const maxWidth = width === 'default' ? t.layout.maxContentWidth : width === 'wide' ? t.layout.maxWideContentWidth : undefined;
  const onBack = typeof back === 'function' ? back : () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={[styles.bar, !transparent && { backgroundColor: t.colors.background }]}>
      <View style={[styles.barRow, { maxWidth, width: '100%', alignSelf: 'center' }]}>
        {canBack ? <IconButton icon="arrow-back" accessibilityLabel="Go back" onPress={onBack} /> : <View style={styles.sideSpacer} />}
        <View style={styles.titleWrap}>
          {!large && title ? (
            <Text variant="title3" numberOfLines={1} accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {!large && subtitle ? (
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View style={styles.actions}>{actions}</View>
      </View>
      {large && title ? (
        <View style={[styles.largeTitle, { maxWidth, width: '100%', alignSelf: 'center' }]}>
          <Text variant="title1" accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="callout" tone="secondary">
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** Heading above a group of content, with an optional action link on the right. */
export function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }}>
      <Text variant="title3" accessibilityRole="header">
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Text variant="subhead" weight="semibold" tone="primary" onPress={onAction} accessibilityRole="link" style={{ paddingVertical: t.space.sm }}>
          {actionLabel}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingTop: t.space.sm },
  footer: {
    paddingTop: t.space.md,
    paddingHorizontal: 0,
    backgroundColor: t.colors.surface,
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
  },
  bar: { paddingHorizontal: t.space.sm },
  barRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: t.space.xs },
  sideSpacer: { width: t.space.sm },
  titleWrap: { flex: 1, paddingHorizontal: t.space.xs },
  actions: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs },
  largeTitle: { paddingHorizontal: t.layout.screenPadding - t.space.sm, paddingBottom: t.space.md, gap: t.space.xs },
}));
