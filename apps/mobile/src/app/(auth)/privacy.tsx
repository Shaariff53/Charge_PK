import React from 'react';
import { useTranslation } from '@/locales/i18n';
import { Screen, TopBar } from '@/ui';
import { LegalDocument } from '@/features/auth/LegalDocument';
import { PRIVACY } from '@/features/auth/legalContent';

export default function PrivacyScreen() {
  const { t } = useTranslation();
  return (
    <Screen header={<TopBar back />}>
      <LegalDocument doc={{ ...PRIVACY, title: t('legal.privacyTitle') }} />
    </Screen>
  );
}
