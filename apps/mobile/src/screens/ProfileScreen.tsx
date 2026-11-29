import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { useAppStore } from '@/store/appStore';
import { authRepository } from '@/services';
import { useTranslation } from '@/locales/i18n';
import { UserRole } from '@/types';

interface ProfileScreenProps {
  role: UserRole;
  onSwitchRole: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = () => {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t, language } = useTranslation();
  const isTablet = width >= 768;

  const user = useAppStore((state) => state.user);
  const activeRole = useAppStore((state) => state.activeRole);
  const switchActiveRole = useAppStore((state) => state.switchActiveRole);
  const addRole = useAppStore((state) => state.addRole);
  const logout = useAppStore((state) => state.logout);

  const roles = user?.roles || [activeRole];
  const hasBothRoles = roles.includes('driver') && roles.includes('host');
  const isHostOnly = roles.includes('host') && !roles.includes('driver');
  const isDriverOnly = roles.includes('driver') && !roles.includes('host');

  const handleRoleSelect = (targetRole: UserRole) => {
    if (activeRole === targetRole) return;

    if (roles.includes(targetRole)) {
      switchActiveRole(targetRole);
      if (targetRole === 'host') {
        router.replace('/(host)/(tabs)/dashboard');
      } else {
        router.replace('/(driver)/(tabs)/explore');
      }
    }
  };

  const handleActivateHost = async () => {
    try {
      if (user) {
        await authRepository.setUserRoles(user.id, ['driver', 'host'], 'host');
      }
      addRole('host');
      router.replace('/(host)/(tabs)/dashboard');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not activate host mode.');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      t('auth.logout') || 'Log Out',
      t('auth.logoutConfirm') || 'Are you sure you want to log out of Charge.pk?',
      [
        { text: t('auth.cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('auth.logout') || 'Log Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await authRepository.logout();
            } catch (_) {
              // ignore
            }
            logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  const profileOptions = [
    {
      icon: 'settings-outline',
      title: 'App Settings & Notifications',
      subtitle: 'Push notifications, language & offline cache',
      action: () => router.push('/settings'),
    },
    {
      icon: 'help-buoy-outline',
      title: 'Help & 24/7 Support Desk',
      subtitle: 'WhatsApp dispatch, emergency hotline & FAQ',
      action: () => router.push('/support'),
    },
    {
      icon: 'card-outline',
      title: 'Payment Methods & Raast',
      subtitle: user?.raastId || 'Raast ID & 1Link Connected',
      action: () => Alert.alert('Payment Methods', 'Manage your Raast ID, JazzCash and 1Link IBAN accounts.'),
    },
    {
      icon: 'receipt-outline',
      title: 'Billing Invoices',
      subtitle: 'Download PDF tax receipts (paisa billing)',
      action: () => Alert.alert('Billing Invoices', 'Monthly statements with GST breakdown available.'),
    },
    {
      icon: 'document-text-outline',
      title: 'Terms of Service',
      subtitle: 'Community EV charging & safety agreement',
      action: () => router.push('/legal/terms'),
    },
    {
      icon: 'lock-closed-outline',
      title: 'Privacy Policy',
      subtitle: 'SBP compliant banking & data protection',
      action: () => router.push('/legal/privacy'),
    },
    {
      icon: 'home-outline',
      title: 'Host Electricity Agreement',
      subtitle: 'Host terms & electrical safety declaration',
      action: () => router.push('/legal/host-agreement'),
    },
    {
      icon: 'speedometer-outline',
      title: 'Driver Etiquette Guidelines',
      subtitle: 'Overstay rules and parking etiquette',
      action: () => router.push('/legal/driver-guidelines'),
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, isTablet && styles.contentTablet]}
    >
      {/* Profile Header Card */}
      <View style={styles.profileCard}>
        <Image
          source={{
            uri:
              user?.avatar ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop',
          }}
          style={styles.avatar}
        />
        <View style={styles.profileText}>
          <Text style={styles.userName}>{user?.name || 'EV Community Member'}</Text>
          <Text style={styles.userPhone}>{user?.phone || '+92 300 9876543'}</Text>
          {user?.email && <Text style={styles.userEmail}>{user.email}</Text>}
          <View style={styles.cityPill}>
            <Ionicons name="location" size={12} color={THEME.colors.primaryDark} />
            <Text style={styles.cityText}>{user?.city || 'Lahore, Pakistan'}</Text>
          </View>
        </View>
      </View>

      {/* Role Switcher Section */}
      <View style={styles.roleSection}>
        <Text style={styles.sectionHeading}>ACTIVE ACCOUNT ROLE</Text>

        {hasBothRoles ? (
          <View style={styles.roleSwitcherContainer}>
            <TouchableOpacity
              style={[
                styles.roleSwitchBtn,
                activeRole === 'driver' && styles.roleSwitchBtnActiveDriver,
              ]}
              onPress={() => handleRoleSelect('driver')}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeRole === 'driver' }}
            >
              <Ionicons
                name="car-sport"
                size={18}
                color={activeRole === 'driver' ? '#ffffff' : THEME.colors.textSecondary}
              />
              <Text
                style={[
                  styles.roleSwitchText,
                  activeRole === 'driver' && styles.roleSwitchTextActive,
                ]}
              >
                Driver Mode
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.roleSwitchBtn,
                activeRole === 'host' && styles.roleSwitchBtnActiveHost,
              ]}
              onPress={() => handleRoleSelect('host')}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeRole === 'host' }}
            >
              <Ionicons
                name="flash"
                size={18}
                color={activeRole === 'host' ? '#ffffff' : THEME.colors.textSecondary}
              />
              <Text
                style={[
                  styles.roleSwitchText,
                  activeRole === 'host' && styles.roleSwitchTextActive,
                ]}
              >
                Host Hub
              </Text>
            </TouchableOpacity>
          </View>
        ) : isDriverOnly ? (
          <View style={styles.promoBanner}>
            <View style={styles.promoIconBox}>
              <Ionicons name="flash" size={24} color={THEME.colors.solarAmber} />
            </View>
            <View style={styles.promoTextBox}>
              <Text style={styles.promoTitle}>Earn as a Charger Host</Text>
              <Text style={styles.promoSubtitle}>
                Monetize your solar charger. Earn up to ₨ 45,000/mo with instant Raast settlements.
              </Text>
              <TouchableOpacity
                style={styles.activateBtn}
                onPress={handleActivateHost}
                activeOpacity={0.8}
              >
                <Text style={styles.activateBtnText}>Activate Host Hub</Text>
                <Ionicons name="arrow-forward" size={14} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.promoBanner}>
            <View style={styles.promoIconBox}>
              <Ionicons name="car-sport" size={24} color={THEME.colors.primary} />
            </View>
            <View style={styles.promoTextBox}>
              <Text style={styles.promoTitle}>Charge on the Go</Text>
              <Text style={styles.promoSubtitle}>
                Unlock community chargers in Lahore, Karachi, and the M-2 Motorway.
              </Text>
              <TouchableOpacity
                style={styles.activateBtn}
                onPress={() => {
                  addRole('driver');
                  switchActiveRole('driver');
                  router.replace('/(driver)/(tabs)/explore');
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.activateBtnText}>Activate Driver Mode</Text>
                <Ionicons name="arrow-forward" size={14} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Settings list */}
      <View style={styles.menuSection}>
        <Text style={styles.sectionHeading}>PREFERENCES & LEGAL</Text>
        {profileOptions.map((opt, i) => (
          <TouchableOpacity
            key={i}
            style={styles.menuItem}
            onPress={opt.action}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <View style={styles.menuIconContainer}>
              <Ionicons name={opt.icon as any} size={20} color={THEME.colors.primaryDark} />
            </View>
            <View style={styles.menuTextGroup}>
              <Text style={styles.menuTitle}>{opt.title}</Text>
              <Text style={styles.menuSubtitle}>{opt.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={THEME.colors.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout Action */}
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={handleLogout}
        activeOpacity={0.7}
        accessibilityRole="button"
      >
        <Ionicons name="log-out-outline" size={20} color={THEME.colors.error} />
        <Text style={styles.logoutText}>{t('auth.logout') || 'Log Out'}</Text>
      </TouchableOpacity>

      <Text style={styles.versionNote}>Charge.pk v1.0.0 • Verified Pakistan EV Network</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  contentTablet: {
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: THEME.colors.surface,
    padding: 16,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 20,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: THEME.colors.primary,
  },
  profileText: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginBottom: 2,
  },
  userPhone: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    fontWeight: '500',
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginBottom: 4,
  },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.colors.primaryMint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: THEME.radii.full,
    alignSelf: 'flex-start',
    marginTop: 2,
  },
  cityText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.primaryDark,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  roleSection: {
    marginBottom: 24,
  },
  roleSwitcherContainer: {
    flexDirection: 'row',
    backgroundColor: THEME.colors.surfaceVariant,
    padding: 4,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  roleSwitchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: THEME.radii.md,
    minHeight: 44,
  },
  roleSwitchBtnActiveDriver: {
    backgroundColor: THEME.colors.primary,
  },
  roleSwitchBtnActiveHost: {
    backgroundColor: THEME.colors.solarAmber,
  },
  roleSwitchText: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textSecondary,
  },
  roleSwitchTextActive: {
    color: '#ffffff',
  },
  promoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: THEME.colors.surface,
    padding: 16,
    borderRadius: THEME.radii.lg,
    borderWidth: 1.5,
    borderColor: THEME.colors.solarAmber,
  },
  promoIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.solarAmberBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoTextBox: {
    flex: 1,
  },
  promoTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    marginBottom: 4,
  },
  promoSubtitle: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 10,
  },
  activateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radii.md,
    alignSelf: 'flex-start',
    minHeight: 36,
  },
  activateBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  menuSection: {
    backgroundColor: THEME.colors.surface,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    minHeight: 52,
  },
  menuIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuTextGroup: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.colors.errorBg,
    borderRadius: THEME.radii.lg,
    borderWidth: 1,
    borderColor: THEME.colors.error,
    paddingVertical: 14,
    minHeight: 48,
    marginBottom: 16,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.error,
  },
  versionNote: {
    textAlign: 'center',
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginTop: 8,
  },
});
