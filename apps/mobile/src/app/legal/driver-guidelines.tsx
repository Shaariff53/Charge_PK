import React from 'react';
import { useTranslation } from '@/locales/i18n';
import { sentenceCase } from '@/features/shared/format';
import { LegalDocument } from '@/features/shared/LegalDocument';

export default function DriverGuidelinesScreen() {
  const { t } = useTranslation();
  return (
    <LegalDocument
      barTitle="Driver guidelines"
      title={sentenceCase(t('legal.driverGuidelinesTitle'))}
      updated="November 2026"
      summary="How to be a good guest at someone's home charger."
      draftNotice="These guidelines are community recommendations and are still being reviewed by our lawyers."
      sections={[
        {
          heading: 'Unplug on time',
          body: [
            "When your car reaches its target charge or your booking ends, you have 15 minutes to move it. After that, the host's idle fee (Rs 100 to Rs 300 per hour) is added, so the bay is free for the next driver.",
          ],
        },
        {
          heading: 'Driveway and porch courtesy',
          bullets: [
            "Park only in the host's marked bay.",
            "Do not block paths, gates or the neighbours' driveways.",
            'Respect quiet hours and prayer times.',
            'Keep music and accessories off while parked at a home.',
          ],
        },
        {
          heading: 'Cable and connector care',
          body: ['Handle cables with care. When you finish, hang the cable back on its holder and never leave the plug on wet ground.'],
        },
        {
          heading: 'Reviews',
          body: ['Leave an honest 1 to 5 star review after each session. Fair feedback keeps charging reliable for everyone.'],
        },
      ]}
    />
  );
}
