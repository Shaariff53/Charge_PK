import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/theme';
import { Button } from '@/components/ui';
import { useTranslation } from '@/locales/i18n';

export default function LanguageScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { t, language, switchLanguage } = useTranslation();
  const isTablet = width >= 768;

  const handleContinue = () => {
    router.push('/(auth)/welcome');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, isTablet && styles.containerTablet]}>
        {/* Header Section */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={24} color={THEME.colors.textPrimary} />
          </TouchableOpacity>

          <View style={styles.iconCircle}>
            <Ionicons name="language" size={32} color={THEME.colors.primary} />
          </View>
          <Text style={styles.title}>{t('auth.chooseLanguage')}</Text>
          <Text style={styles.subtitle}>{t('auth.chooseLanguageSub')}</Text>
        </View>

        {/* Language Options */}
        <View style={styles.optionsList}>
          {/* English Option */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              language === 'en' && styles.optionCardActive,
            ]}
            onPress={() => switchLanguage('en')}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ selected: language === 'en' }}
          >
            <View style={styles.optionContent}>
              <View style={styles.flagBox}>
                <Text style={styles.flagEmoji}>🇬🇧</Text>
              </View>
              <View style={styles.optionTextCol}>
                <Text style={styles.optionTitle}>{t('auth.english')}</Text>
                <Text style={styles.optionSubtitle}>{t('auth.englishSub')}</Text>
              </View>
            </View>
            <View
              style={[
                styles.radioOuter,
                language === 'en' && styles.radioOuterActive,
              ]}
            >
              {language === 'en' && <View style={styles.radioInner} />}
            </View>
          </TouchableOpacity>

          {/* Urdu Option */}
          <TouchableOpacity
            style={[
              styles.optionCard,
              language === 'ur' && styles.optionCardActive,
            ]}
            onPress={() => switchLanguage('ur')}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ selected: language === 'ur' }}
          >
            <View style={styles.optionContent}>
              <View style={styles.flagBox}>
                <Text style={styles.flagEmoji}>🇵🇰</Text>
              </View>
              <View style={styles.optionTextCol}>
                <Text style={styles.optionTitle}>{t('auth.urdu')}</Text>
                <Text style={styles.optionSubtitle}>{t('auth.urduSub')}</Text>
              </View>
            </View>
            <View
              style={[
                styles.radioOuter,
                language === 'ur' && styles.radioOuterActive,
              ]}
            >
              {language === 'ur' && <View style={styles.radioInner} />}
            </View>
          </TouchableOpacity>
        </View>

        {/* Continue Button */}
        <View style={styles.footer}>
          <Button
            title={t('auth.verifyContinue')}
            variant="primary"
            size="lg"
            fullWidth
            onPress={handleContinue}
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
  backButton: {
    alignSelf: 'flex-start',
    width: 44,
    height: 44,
    justifyContent: 'center',
    marginBottom: 8,
  },
  header: {
    alignItems: 'center',
    marginTop: 8,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: THEME.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  optionsList: {
    gap: 16,
    marginVertical: 32,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: THEME.radii.lg,
    borderWidth: 2,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
    minHeight: 76,
  },
  optionCardActive: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.primaryMint,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  flagBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flagEmoji: {
    fontSize: 22,
  },
  optionTextCol: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: THEME.colors.textPrimary,
    marginBottom: 2,
  },
  optionSubtitle: {
    fontSize: 12,
    color: THEME.colors.textSecondary,
    lineHeight: 16,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: THEME.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  radioOuterActive: {
    borderColor: THEME.colors.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: THEME.colors.primary,
  },
  footer: {
    marginBottom: 16,
  },
});
