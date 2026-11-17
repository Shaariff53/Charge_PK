import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  useWindowDimensions,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button } from '@/components/ui';
import { useTranslation } from '@/locales/i18n';
import { authRepository } from '@/services';
import { useAppStore } from '@/store/appStore';
import { UserRole } from '@/types';

type RoleOption = 'driver' | 'host' | 'both';

export default function RoleSelectionScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const isTablet = width >= 768;

  const tempAuth = useAppStore((state) => state.tempAuth);
  const setUser = useAppStore((state) => state.setUser);
  const setToken = useAppStore((state) => state.setToken);
  const setHasCompletedOnboarding = useAppStore((state) => state.setHasCompletedOnboarding);

  const [selectedRole, setSelectedRole] = useState<RoleOption>('driver');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFinish = async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const userId = tempAuth?.userId || 'usr-temp';

      let roles: UserRole[];
      let activeRole: UserRole;

      if (selectedRole === 'driver') {
        roles = ['driver'];
        activeRole = 'driver';
      } else if (selectedRole === 'host') {
        roles = ['host'];
        activeRole = 'host';
      } else {
        roles = ['driver', 'host'];
        activeRole = 'driver';
      }

      const updatedUser = await authRepository.setUserRoles(userId, roles, activeRole);

      // Persist to store
      setUser(updatedUser);
      if (tempAuth?.token) {
        setToken(tempAuth.token);
      }
      setHasCompletedOnboarding(true);

      // Route to destination
      if (activeRole === 'host') {
        router.replace('/(host)/(tabs)/dashboard');
      } else {
        router.replace('/(driver)/(tabs)/explore');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to complete setup. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.scrollContentTablet,
        ]}
      >
        {/* Top Nav */}
        <View style={styles.topNav}>
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => router.back()}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="people" size={32} color={THEME.colors.primary} />
          </View>
          <Text style={styles.title}>{t('auth.roleTitle')}</Text>
          <Text style={styles.subtitle}>{t('auth.roleSubtitle')}</Text>
        </View>

        {/* 3 Role Options */}
        <View style={styles.optionsList}>
          {/* 1. Driver Option */}
          <TouchableOpacity
            style={[
              styles.card,
              selectedRole === 'driver' && styles.cardSelected,
            ]}
            onPress={() => setSelectedRole('driver')}
            activeOpacity={0.85}
            accessibilityRole="radio"
            accessibilityState={{ selected: selectedRole === 'driver' }}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconBox, { backgroundColor: THEME.colors.primaryMint }]}>
                <Ionicons name="car-sport" size={24} color={THEME.colors.primary} />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>{t('auth.roleDriverTitle')}</Text>
                <Text style={styles.cardTag}>Find & Charge</Text>
              </View>
              <View
                style={[
                  styles.radioOuter,
                  selectedRole === 'driver' && styles.radioOuterSelected,
                ]}
              >
                {selectedRole === 'driver' && <View style={styles.radioInner} />}
              </View>
            </View>

            <Text style={styles.cardDescription}>{t('auth.roleDriverDesc')}</Text>

            <View style={styles.perksRow}>
              <View style={styles.perkPill}>
                <Text style={styles.perkText}>⚡ 120kW Fast Chargers</Text>
              </View>
              <View style={styles.perkPill}>
                <Text style={styles.perkText}>📊 Live Battery Telemetry</Text>
              </View>
              <View style={styles.perkPill}>
                <Text style={styles.perkText}>🇵🇰 Raast Auto-Settle</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* 2. Host Option */}
          <TouchableOpacity
            style={[
              styles.card,
              selectedRole === 'host' && styles.cardSelected,
            ]}
            onPress={() => setSelectedRole('host')}
            activeOpacity={0.85}
            accessibilityRole="radio"
            accessibilityState={{ selected: selectedRole === 'host' }}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconBox, { backgroundColor: THEME.colors.solarAmberBg }]}>
                <Ionicons name="flash" size={24} color={THEME.colors.solarAmber} />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>{t('auth.roleHostTitle')}</Text>
                <Text style={styles.cardTag}>Earn Passive Income</Text>
              </View>
              <View
                style={[
                  styles.radioOuter,
                  selectedRole === 'host' && styles.radioOuterSelected,
                ]}
              >
                {selectedRole === 'host' && <View style={styles.radioInner} />}
              </View>
            </View>

            <Text style={styles.cardDescription}>{t('auth.roleHostDesc')}</Text>

            <View style={styles.perksRow}>
              <View style={styles.perkPill}>
                <Text style={styles.perkText}>☀️ Monetize Solar Array</Text>
              </View>
              <View style={styles.perkPill}>
                <Text style={styles.perkText}>💰 Set Your Own Tariff</Text>
              </View>
              <View style={styles.perkPill}>
                <Text style={styles.perkText}>🛡️ Automated Gate Pass</Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* 3. Both Option */}
          <TouchableOpacity
            style={[
              styles.card,
              selectedRole === 'both' && styles.cardSelected,
            ]}
            onPress={() => setSelectedRole('both')}
            activeOpacity={0.85}
            accessibilityRole="radio"
            accessibilityState={{ selected: selectedRole === 'both' }}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconBox, { backgroundColor: '#EDE9FE' }]}>
                <Ionicons name="swap-horizontal" size={24} color="#7C3AED" />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>{t('auth.roleBothTitle')}</Text>
                <Text style={styles.cardTag}>Full Access (Recommended)</Text>
              </View>
              <View
                style={[
                  styles.radioOuter,
                  selectedRole === 'both' && styles.radioOuterSelected,
                ]}
              >
                {selectedRole === 'both' && <View style={styles.radioInner} />}
              </View>
            </View>

            <Text style={styles.cardDescription}>{t('auth.roleBothDesc')}</Text>

            <View style={styles.perksRow}>
              <View style={styles.perkPill}>
                <Text style={styles.perkText}>🚗 Book & Charge Anytime</Text>
              </View>
              <View style={styles.perkPill}>
                <Text style={styles.perkText}>🏠 Host Revenue Hub</Text>
              </View>
              <View style={styles.perkPill}>
                <Text style={styles.perkText}>🔄 Switch Mode in 1 Tap</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Error message */}
        {errorMessage && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={16} color={THEME.colors.error} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        {/* Action Button */}
        <View style={styles.footer}>
          <Button
            title={t('auth.completeSetup')}
            variant="primary"
            size="lg"
            loading={loading}
            disabled={loading}
            fullWidth
            onPress={handleFinish}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  scrollContentTablet: {
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  topNav: {
    height: 48,
    justifyContent: 'center',
  },
  navButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: THEME.colors.primaryMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  optionsList: {
    gap: 14,
    marginVertical: 12,
  },
  card: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    borderWidth: 2,
    borderColor: THEME.colors.border,
    padding: 16,
  },
  cardSelected: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryMint,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  cardIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitleCol: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
  },
  cardTag: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    marginTop: 1,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: THEME.colors.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: THEME.colors.primary,
  },
  cardDescription: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  perksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  perkPill: {
    backgroundColor: THEME.colors.surfaceVariant,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radii.full,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  perkText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.textPrimary,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.errorBg,
    padding: 12,
    borderRadius: THEME.radii.md,
    borderWidth: 1,
    borderColor: THEME.colors.error,
    marginVertical: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: THEME.colors.error,
    fontWeight: '600',
  },
  footer: {
    marginTop: 20,
  },
});
