import React from 'react';
import { useTranslation } from '@/locales/i18n';
import { sentenceCase } from '@/features/shared/format';
import { LegalDocument } from '@/features/shared/LegalDocument';

export default function TermsScreen() {
  const { t } = useTranslation();
  return (
    <LegalDocument
      barTitle="Terms"
      title={sentenceCase(t('legal.termsTitle'))}
      updated="November 2026"
      summary="The rules for booking, paying for and hosting EV charging on Charge.pk. These terms follow the laws of Pakistan."
      draftNotice="These terms are sample operating rules and are still being reviewed by our lawyers. They may change before launch."
      sections={[
        {
          heading: 'Welcome to Charge.pk',
          body: [
            "Charge.pk is Pakistan's community marketplace for EV charging. By using the app you agree to these terms and to the local rules that apply where you charge.",
          ],
        },
        {
          heading: 'Payments and booking settlement',
          body: [
            'Every booking is paid in advance with JazzCash, Easypaisa, Raast QR or a payment card. Your payment is held securely until the charging session is complete. The host is then paid their share.',
          ],
        },
        {
          heading: '12% platform fee',
          body: [
            'A 12% platform fee is taken from each completed charging payment. It covers payment processing, customer support and running the platform. The full price, fee included, is shown before you pay.',
          ],
        },
        {
          heading: 'Cancellations and refunds',
          bullets: [
            'Cancel more than 2 hours before your slot: you get a 100% refund.',
            'Cancel within 2 hours of your slot: you get a 50% refund, and 50% goes to the host for holding the bay.',
            'If the host cancels or cannot give you access, you get a 100% refund straight away.',
          ],
        },
        {
          heading: 'Gate access and security',
          body: [
            'Drivers must follow the security rules of gated communities such as DHA, Bahria Town and Askari. Misusing a digital gate pass leads to immediate account suspension and may be reported to the society administration.',
          ],
        },
      ]}
    />
  );
}
