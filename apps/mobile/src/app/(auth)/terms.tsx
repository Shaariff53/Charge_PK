import React from 'react';
import { useTranslation } from '@/locales/i18n';
import { Screen, TopBar } from '@/ui';
import { LegalDocument } from '@/features/auth/LegalDocument';
import { TERMS } from '@/features/auth/legalContent';

export default function TermsScreen() {
  const { t } = useTranslation();
  return (
    <Screen header={<TopBar back />}>
      <LegalDocument doc={{ ...TERMS, title: t('legal.termsTitle') }} />
    </Screen>
  );
}
