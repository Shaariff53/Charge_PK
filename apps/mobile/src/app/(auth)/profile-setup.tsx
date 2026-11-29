import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  useWindowDimensions,
  TouchableOpacity,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button, Input, Select } from '@/components/ui';
import { useTranslation } from '@/locales/i18n';
import { authRepository } from '@/services';
import { useAppStore } from '@/store/appStore';

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=160&auto=format&fit=crop',
];

const CITY_OPTIONS = [
  { label: 'Lahore (DHA, Gulberg, Bahria)', value: 'Lahore' },
  { label: 'Islamabad / Rawalpindi (Blue Area, F-6 to F-11, Bahria)', value: 'Islamabad' },
  { label: 'Karachi (Clifton, DHA, KDA)', value: 'Karachi' },
  { label: 'Faisalabad (Canal Road, Madina Town)', value: 'Faisalabad' },
  { label: 'Multan (Cantt, Bosan Road)', value: 'Multan' },
  { label: 'Peshawar (University Town, Hayatabad)', value: 'Peshawar' },
  { label: 'M-2 Motorway Corridors (Bhera / Sukheke)', value: 'M-2 Corridor' },
];

export default function ProfileSetupScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const isTablet = width >= 768;

  const tempAuth = useAppStore((state) => state.tempAuth);
  const setTempAuth = useAppStore((state) => state.setTempAuth);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_PRESETS[0]);
  const [selectedCity, setSelectedCity] = useState('Lahore');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleContinue = async () => {
    setErrorMessage(null);
    if (!name || name.trim().length < 2) {
      setErrorMessage('Please enter your full name (at least 2 characters).');
      return;
    }

    // Basic email format check if entered
    if (email && email.trim().length > 0) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        setErrorMessage('Please enter a valid email address or leave it blank.');
        return;
      }
    }

    setLoading(true);
    try {
      const userId = tempAuth?.userId || 'usr-temp';
      const updatedUser = await authRepository.completeProfile(userId, {
        name: name.trim(),
        email: email.trim() || undefined,
        avatar: selectedAvatar,
        city: selectedCity,
      });

      setTempAuth({
        ...tempAuth,
        phone: tempAuth?.phone || updatedUser.phone,
        userId: updatedUser.id,
      });

      router.push('/(auth)/role-selection');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            isTablet && styles.scrollContentTablet,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Bar */}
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
            <Text style={styles.title}>{t('auth.profileTitle')}</Text>
            <Text style={styles.subtitle}>{t('auth.profileSubtitle')}</Text>
          </View>

          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarPreviewContainer}>
              <Image source={{ uri: selectedAvatar }} style={styles.mainAvatar} />
              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={16} color="#ffffff" />
              </View>
            </View>

            <Text style={styles.avatarPickerLabel}>Choose Profile Photo Preset</Text>
            <View style={styles.presetsRow}>
              {AVATAR_PRESETS.map((url, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.presetThumbTouchable,
                    selectedAvatar === url && styles.presetThumbSelected,
                  ]}
                  onPress={() => setSelectedAvatar(url)}
                  activeOpacity={0.8}
                  accessibilityLabel={`Select avatar ${idx + 1}`}
                  accessibilityRole="button"
                >
                  <Image source={{ uri: url }} style={styles.presetThumb} />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Form Fields */}
          <View style={styles.formSection}>
            <Input
              label={t('auth.fullName')}
              placeholder={t('auth.namePlaceholder') || 'e.g. Hamza Khan'}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errorMessage) setErrorMessage(null);
              }}
              error={errorMessage && (!name || name.trim().length < 2) ? errorMessage : undefined}
              leftIcon="person-outline"
              autoCapitalize="words"
            />

            <Input
              label={t('auth.email')}
              placeholder={t('auth.emailPlaceholder') || 'e.g. hamza@charge.pk'}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errorMessage) setErrorMessage(null);
              }}
              helperText={t('auth.emailNote')}
              leftIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Select
              label={t('auth.city')}
              options={CITY_OPTIONS}
              selectedValue={selectedCity}
              onSelect={setSelectedCity}
              placeholder="Select your city"
            />

            {/* Error Banner */}
            {errorMessage && name.trim().length >= 2 && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color={THEME.colors.error} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            )}
          </View>

          {/* Action Footer */}
          <View style={styles.footer}>
            <Button
              title="Continue to Role Selection"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={loading || !name.trim()}
              fullWidth
              onPress={handleContinue}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
  },
  keyboardAvoid: {
    flex: 1,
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
    marginBottom: 4,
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
    paddingHorizontal: 16,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarPreviewContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  mainAvatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: THEME.colors.primary,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: THEME.colors.primary,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  avatarPickerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.textSecondary,
    marginBottom: 10,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  presetThumbTouchable: {
    padding: 3,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'transparent',
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetThumbSelected: {
    borderColor: THEME.colors.primary,
  },
  presetThumb: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  formSection: {
    gap: 4,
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
    marginTop: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: THEME.colors.error,
    fontWeight: '600',
  },
  footer: {
    marginTop: 24,
  },
});
