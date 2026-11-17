import { I18nManager } from 'react-native';
import { useAppStore } from '@/store/appStore';
import en from './en.json';
import ur from './ur.json';

type LocaleData = typeof en;

const translations: Record<'en' | 'ur', LocaleData> = {
  en,
  ur,
};

/**
 * Access nested dictionary value by dot path (e.g. 'common.available')
 */
function getNestedValue(obj: any, path: string): string {
  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return path;
    }
  }
  return typeof current === 'string' ? current : path;
}

/**
 * Translate key with optional parameter substitution {{param}}
 */
export function translate(
  key: string,
  params?: Record<string, string | number>,
  language?: 'en' | 'ur'
): string {
  const lang = language || useAppStore.getState().language || 'en';
  const dict = translations[lang] || translations.en;
  let text = getNestedValue(dict, key);

  if (params) {
    Object.keys(params).forEach((paramKey) => {
      text = text.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(params[paramKey]));
    });
  }

  return text;
}

/**
 * React Hook for translations & RTL toggle
 */
export function useTranslation() {
  const language = useAppStore((state) => state.language);
  const setLanguageState = useAppStore((state) => state.setLanguage);

  const t = (key: string, params?: Record<string, string | number>) => {
    return translate(key, params, language);
  };

  const switchLanguage = (newLang: 'en' | 'ur') => {
    setLanguageState(newLang);
    const isRtl = newLang === 'ur';
    if (I18nManager.isRTL !== isRtl) {
      I18nManager.allowRTL(isRtl);
      I18nManager.forceRTL(isRtl);
    }
  };

  return {
    t,
    language,
    isRTL: language === 'ur',
    switchLanguage,
  };
}
