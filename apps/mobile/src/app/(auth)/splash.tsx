import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from '@/locales/i18n';
import { Button, Icon, Screen, Stack, Text, badgeColors, makeStyles, useReducedMotion, useTheme, type BadgeTone, type IconName } from '@/ui';
import { BrandMark, Wordmark } from '@/features/auth/BrandMark';

const RING = 232;
const SATELLITE = 48;

/** Small icons orbiting the mark: find a charger, solar, the car. Angles in degrees, 0 = right. */
const SATELLITES: { icon: IconName; tone: BadgeTone; angle: number }[] = [
  { icon: 'location-outline', tone: 'success', angle: -38 },
  { icon: 'sunny-outline', tone: 'solar', angle: 162 },
  { icon: 'car-sport-outline', tone: 'primary', angle: 78 },
];

export default function SplashScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const reduced = useReducedMotion();
  const enter = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: reduced ? 0 : theme.motion.slow * 2,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [enter, reduced, theme.motion.slow]);

  const rise = { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] };

  return (
    <Screen
      contentStyle={styles.content}
      footer={
        <>
          <Button title={t('auth.getStarted')} size="lg" fullWidth iconRight="arrow-forward" onPress={() => router.push('/(auth)/language')} />
          <Button title={t('auth.alreadyAccount')} variant="ghost" fullWidth onPress={() => router.push('/(auth)/login')} />
        </>
      }
    >
      <Animated.View style={[styles.hero, rise]}>
        <View style={styles.ring} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.innerRing}>
            <BrandMark size={88} />
          </View>
          {SATELLITES.map((s) => {
            const rad = (s.angle * Math.PI) / 180;
            const r = RING / 2;
            const { bg, fg } = badgeColors(theme, s.tone);
            return (
              <View
                key={s.icon}
                style={[
                  styles.satellite,
                  { backgroundColor: bg, left: r + r * Math.cos(rad) - SATELLITE / 2, top: r + r * Math.sin(rad) - SATELLITE / 2 },
                ]}
              >
                <Icon name={s.icon} size="md" color={fg} />
              </View>
            );
          })}
        </View>

        <Stack gap="sm" align="center">
          <Wordmark />
          <Text variant="body" tone="secondary" align="center" style={styles.tagline}>
            {t('auth.splashTagline')}
          </Text>
        </Stack>
      </Animated.View>
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  content: { flexGrow: 1, justifyContent: 'center', paddingVertical: t.space.xxl },
  hero: { alignItems: 'center', gap: t.space.huge },
  ring: {
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 1,
    borderColor: t.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerRing: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  satellite: {
    position: 'absolute',
    width: SATELLITE,
    height: SATELLITE,
    borderRadius: SATELLITE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: t.colors.background,
  },
  tagline: { maxWidth: 250 },
}));
