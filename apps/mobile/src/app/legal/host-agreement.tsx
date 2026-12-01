import React from 'react';
import { useTranslation } from '@/locales/i18n';
import { sentenceCase } from '@/features/shared/format';
import { LegalDocument } from '@/features/shared/LegalDocument';

export default function HostAgreementScreen() {
  const { t } = useTranslation();
  return (
    <LegalDocument
      barTitle="Host agreement"
      title={sentenceCase(t('legal.hostAgreementTitle'))}
      updated="November 2026"
      summary="What every host agrees to before sharing a charger on Charge.pk."
      draftNotice="This agreement is a set of sample operating rules and is still being reviewed by our lawyers. It may change before launch."
      sections={[
        {
          heading: 'Electrical safety and certified installation',
          body: [
            'Every host confirms that their charger was installed by a qualified electrician, on a dedicated circuit breaker (MCB or RCBO), with tested earthing.',
          ],
        },
        {
          heading: 'Solar net-metering and prices',
          body: [
            'Hosts with on-grid solar declare their system capacity accurately. Hosts set their own rate between Rs 40 and Rs 150 per kWh to cover equipment and running costs.',
          ],
        },
        {
          heading: 'Landlord NOC for rented property',
          body: [
            "If you rent your home or premises, upload a written No Objection Certificate (NOC) from the owner before your charger can be approved.",
          ],
        },
        {
          heading: 'Host support and disputes',
          body: [
            'Charge.pk helps resolve property or equipment incidents that happen during verified bookings, as long as you report them within 24 hours.',
          ],
        },
      ]}
    />
  );
}
