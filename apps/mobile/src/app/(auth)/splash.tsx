import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  useWindowDimensions,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button } from '@/components/ui';
import { useTranslation } from '@/locales/i18n';

export default function SplashScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const isTablet = width >= 768;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, isTablet && styles.containerTablet]}>
        {/* Animated Brand Center */}
        <Animated.View
          style={[
            styles.brandSection,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Logo Badge */}
          <View style={styles.logoOuterGlow}>
            <View style={styles.logoBadge}>
              <Ionicons name="flash" size={44} color="#ffffff" />
            </View>
          </View>

          {/* Title & Flag */}
          <View style={styles.titleRow}>
            <Text style={styles.brandTitle}>
              Charge<Text style={styles.brandDot}>.pk</Text>
            </Text>
            <View style={styles.flagBadge}>
              <Text style={styles.flagText}>🇵🇰</Text>
            </View>
          </View>

          <Text style={styles.tagline}>{t('auth.splashTagline')}</Text>

          {/* Feature Badges */}
          <View style={styles.featuresList}>
            <View style={styles.featurePill}>
              <Ionicons name="speedometer-outline" size={16} color={THEME.colors.primaryDark} />
              <Text style={styles.featureText}>120kW M-2 Corridors</Text>
            </View>
            <View style={styles.featurePill}>
              <Ionicons name="sunny-outline" size={16} color={THEME.colors.solarAmber} />
              <Text style={styles.featureText}>Net-Metered Solar</Text>
            </View>
            <View style={styles.featurePill}>
              <Ionicons name="flash-outline" size={16} color={THEME.colors.primaryDark} />
              <Text style={styles.featureText}>Instant Raast Settlements</Text>
            </View>
          </View>
        </Animated.View>

        {/* Action Controls */}
        <View style={styles.actionSection}>
          <Button
            title={t('auth.getStarted')}
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => router.push('/(auth)/language')}
          />

          <TouchableOpacity
            style={styles.signInButton}
            onPress={() => router.push('/(auth)/login')}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <Text style={styles.signInText}>{t('auth.alreadyAccount')}</Text>
          </TouchableOpacity>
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
    paddingVertical: 24,
  },
  containerTablet: {
    maxWidth: 480,
    alignSelf: 'center',
  },
  brandSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  logoOuterGlow: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: 'rgba(13, 92, 58, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: THEME.colors.textPrimary,
    letterSpacing: -0.5,
  },
  brandDot: {
    color: THEME.colors.primary,
  },
  flagBadge: {
    backgroundColor: THEME.colors.surfaceVariant,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  flagText: {
    fontSize: 16,
  },
  tagline: {
    fontSize: 16,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
    lineHeight: 22,
  },
  featuresList: {
    width: '100%',
    gap: 10,
    alignItems: 'center',
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.surfaceVariant,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: THEME.radii.full,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    minHeight: 44,
    width: '90%',
    justifyContent: 'center',
  },
  featureText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
  },
  actionSection: {
    width: '100%',
    gap: 12,
    marginBottom: 12,
  },
  signInButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInText: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.colors.primary,
  },
});
