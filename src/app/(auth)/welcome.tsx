import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  useWindowDimensions,
  TouchableOpacity,
  Animated,
  PanResponder,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button } from '@/components/ui';
import { useTranslation } from '@/locales/i18n';

interface Slide {
  id: number;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  badge: string;
  badgeColor: string;
  titleKey: string;
  subKey: string;
  tag: string;
}

const SLIDES: Slide[] = [
  {
    id: 0,
    icon: 'map',
    iconColor: THEME.colors.primary,
    badge: 'M-2 Corridor Online',
    badgeColor: THEME.colors.primaryMint,
    titleKey: 'auth.welcomeTitle1',
    subKey: 'auth.welcomeSub1',
    tag: 'Lahore • Islamabad • Bhera • Sukheke • Karachi',
  },
  {
    id: 1,
    icon: 'sunny',
    iconColor: THEME.colors.solarAmber,
    badge: 'Save 80% vs Petrol',
    badgeColor: THEME.colors.solarAmberBg,
    titleKey: 'auth.welcomeTitle2',
    subKey: 'auth.welcomeSub2',
    tag: 'LESCO • K-Electric • IESCO Net-Metered Hosts',
  },
  {
    id: 2,
    icon: 'wallet',
    iconColor: THEME.colors.primaryDark,
    badge: 'Instant Raast Settlement',
    badgeColor: THEME.colors.primaryMint,
    titleKey: 'auth.welcomeTitle3',
    subKey: 'auth.welcomeSub3',
    tag: 'Earn ₨ 35,000 - 65,000+ / month',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const isTablet = width >= 768;

  const [currentIndex, setCurrentIndex] = useState(0);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      router.push('/(auth)/login');
    }
  };

  const handleSkip = () => {
    router.push('/(auth)/login');
  };

  const currentSlide = SLIDES[currentIndex];
  const isLast = currentIndex === SLIDES.length - 1;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, isTablet && styles.containerTablet]}>
        {/* Top Header */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => {
              if (currentIndex > 0) {
                setCurrentIndex((prev) => prev - 1);
              } else {
                router.back();
              }
            }}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkip}
            accessibilityLabel="Skip walkthrough"
            accessibilityRole="button"
          >
            <Text style={styles.skipText}>{t('common.skip') || 'Skip'}</Text>
          </TouchableOpacity>
        </View>

        {/* Carousel Visual Center */}
        <View style={styles.carouselCenter}>
          {/* Hero Icon Graphic */}
          <View style={styles.iconCircleOuter}>
            <View
              style={[
                styles.iconCircleInner,
                { backgroundColor: currentSlide.badgeColor },
              ]}
            >
              <Ionicons
                name={currentSlide.icon}
                size={54}
                color={currentSlide.iconColor}
              />
            </View>
          </View>

          {/* Badge */}
          <View style={styles.badgePill}>
            <Text style={styles.badgeText}>{currentSlide.badge}</Text>
          </View>

          {/* Title & Description */}
          <Text style={styles.slideTitle}>{t(currentSlide.titleKey)}</Text>
          <Text style={styles.slideDescription}>{t(currentSlide.subKey)}</Text>

          {/* Extra Pakistan context tag */}
          <View style={styles.locationTag}>
            <Ionicons name="location" size={14} color={THEME.colors.primary} />
            <Text style={styles.locationTagText}>{currentSlide.tag}</Text>
          </View>
        </View>

        {/* Pagination & Footer Controls */}
        <View style={styles.footerSection}>
          {/* Dot Indicators */}
          <View style={styles.dotsRow}>
            {SLIDES.map((_, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => setCurrentIndex(idx)}
                style={[
                  styles.dot,
                  idx === currentIndex ? styles.dotActive : styles.dotInactive,
                ]}
                accessibilityLabel={`Go to slide ${idx + 1}`}
                accessibilityRole="button"
              />
            ))}
          </View>

          {/* Primary Action Button */}
          <Button
            title={isLast ? t('auth.getStarted') : (t('common.next') || 'Next')}
            variant="primary"
            size="lg"
            fullWidth
            onPress={handleNext}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
  },
  container: {
    flex: 1,
    width: '100%',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  containerTablet: {
    maxWidth: 480,
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
  },
  navButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
  },
  skipButton: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
  },
  carouselCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  iconCircleOuter: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  iconCircleInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    backgroundColor: THEME.colors.surfaceVariant,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 16,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  slideTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 30,
    paddingHorizontal: 10,
  },
  slideDescription: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
    paddingHorizontal: 12,
  },
  locationTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: THEME.radii.full,
  },
  locationTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.primaryDark,
  },
  footerSection: {
    width: '100%',
    gap: 20,
    marginBottom: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 24,
    backgroundColor: THEME.colors.primary,
  },
  dotInactive: {
    width: 8,
    backgroundColor: THEME.colors.border,
  },
});
