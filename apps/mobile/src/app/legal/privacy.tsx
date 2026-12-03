import React from 'react';
import { useTranslation } from '@/locales/i18n';
import { sentenceCase } from '@/features/shared/format';
import { LegalDocument } from '@/features/shared/LegalDocument';

export default function PrivacyScreen() {
  const { t } = useTranslation();
  return (
    <LegalDocument
      barTitle="Privacy"
      title={sentenceCase(t('legal.privacyTitle'))}
      updated="November 2026"
      summary="What we collect, why we collect it and how we protect it."
      draftNotice="This privacy policy is still being reviewed by our lawyers and may change before launch."
      sections={[
        {
          heading: 'Data we collect',
          body: [
            'We collect your mobile number, full name and vehicle number plate. We use your GPS location only while the app is open, to show chargers near you.',
            'For hosts, we also collect CNIC photos and electricity bills, only to verify property ownership and prevent fake listings.',
          ],
        },
        {
          heading: 'CNIC and document security',
          body: [
            'Host verification documents (CNIC front and back, utility bill, landlord NOC) are stored encrypted. They are never shown to drivers or shared with third parties.',
          ],
        },
        {
          heading: 'Exact address privacy',
          body: [
            "A host's exact house and street address is hidden on the public map. The address and gate PIN are shown only to a driver with a confirmed booking, from 2 hours before it starts.",
          ],
        },
        {
          heading: 'Deleting your account',
          body: [
            'You can ask us to delete your account at any time from Settings, under Delete account. For now, our support team handles these requests by hand and confirms with you before anything is removed.',
            'After deletion, your identity records, vehicle details and payment history are removed from our active systems, except records the law requires us to keep.',
          ],
        },
      ]}
    />
  );
}
