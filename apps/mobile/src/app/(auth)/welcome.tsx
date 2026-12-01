import React, { useEffect, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/locales/i18n';
import { Button, Icon, Screen, Stack, Text, TopBar, badgeColors, makeStyles, useReducedMotion, useTheme, type BadgeTone, type IconName } from '@/ui';
import { PageDots } from '@/features/auth/PageDots';

interface Slide {
  icon: IconName;
  tone: BadgeTone;
  eyebrow: string;
  titleKey: string;
  subKey: string;
}

const SLIDES: Slide[] = [
  { icon: 'navigate-outline', tone: 'primary', eyebrow: 'For drivers', titleKey: 'auth.welcomeTitle1', subKey: 'auth.welcomeSub1' },
  { icon: 'sunny-outline', tone: 'solar', eyebrow: 'Clean energy', titleKey: 'auth.welcomeTitle2', subKey: 'auth.welcomeSub2' },
  { icon: 'wallet-outline', tone: 'success', eyebrow: 'For hosts', titleKey: 'auth.welcomeTitle3', subKey: 'auth.welcomeSub3' },
];

const SWIPE_DISTANCE = 48;

export default function WelcomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const reduced = useReducedMotion();

  // Which slide is showing, and which way the last move went (for the slide-in direction).
  const [{ index, direction }, setPage] = useState({ index: 0, direction: 1 });
  const anim = useState(() => new Animated.Value(1))[0];
  const slide = SLIDES[index]!;
  const isLast = index === SLIDES.length - 1;
  const { bg, fg } = badgeColors(theme, slide.tone);

  const goToLogin = () => router.push('/(auth)/login');

  // Move one slide forward (1) or back (-1). It only uses the state setter, so the swipe
  // responder below, which is created once, can call it safely.
  const step = (delta: 1 | -1) =>
    setPage((page) => {
      const next = page.index + delta;
      return next < 0 || next >= SLIDES.length ? page : { index: next, direction: delta };
    });

  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderRelease: (_, g) => {
        if (g.dx <= -SWIPE_DISTANCE) step(1);
        else if (g.dx >= SWIPE_DISTANCE) step(-1);
      },
    })
  );

  useEffect(() => {
    if (reduced) {
      anim.setValue(1);
      return;
    }
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: theme.motion.base,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [index, anim, reduced, theme.motion.base]);

  const slideStyle = {
    opacity: anim,
    transform: [{ translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [24 * direction, 0] }) }],
  };

  return (
    <Screen
      header={
        <TopBar
          back={() => (index > 0 ? step(-1) : router.canGoBack() ? router.back() : router.replace('/(auth)/splash'))}
          actions={!isLast ? <Button title="Skip" variant="ghost" size="sm" onPress={goToLogin} accessibilityLabel="Skip introduction" /> : null}
        />
      }
      contentStyle={styles.content}
      footer={
        <>
          <PageDots count={SLIDES.length} index={index} />
          <Button
            title={isLast ? t('auth.getStarted') : 'Next'}
            size="lg"
            fullWidth
            iconRight="arrow-forward"
            onPress={isLast ? goToLogin : () => step(1)}
          />
        </>
      }
    >
      <Animated.View {...pan.panHandlers} style={[styles.slide, slideStyle]}>
        <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.halo, { backgroundColor: bg }]}>
            <View style={styles.disc}>
              <Icon name={slide.icon} size={56} color={fg} />
            </View>
          </View>
        </View>

        <Stack gap="md" align="center" accessibilityLiveRegion="polite">
          <Text variant="overline" style={{ color: fg }}>
            {slide.eyebrow}
          </Text>
          <Text variant="title1" align="center" accessibilityRole="header">
            {t(slide.titleKey)}
          </Text>
          <Text variant="body" tone="secondary" align="center" style={styles.body}>
            {t(slide.subKey)}
          </Text>
        </Stack>
      </Animated.View>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  content: { flexGrow: 1, justifyContent: 'center', paddingVertical: t.space.xl },
  slide: { alignItems: 'center', gap: t.space.huge },
  art: { alignItems: 'center', justifyContent: 'center' },
  halo: { width: 200, height: 200, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  disc: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...t.elevation(2),
  },
  body: { maxWidth: 440 },
}));
