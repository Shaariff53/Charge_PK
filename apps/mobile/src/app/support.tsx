import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CONTACT } from '@/config/contact';
import { useTranslation } from '@/locales/i18n';
import { useAppStore } from '@/store/appStore';
import { useContactActions } from '@/features/shared/contactActions';
import { FaqList, type Faq } from '@/features/shared/FaqList';
import { formatPhone, sentenceCase } from '@/features/shared/format';
import { ListGroup } from '@/features/shared/ListGroup';
import { ReportProblemForm } from '@/features/shared/ReportProblemForm';
import { Button, Card, Icon, ListItem, Row, Screen, SectionHeader, Stack, Text, TopBar } from '@/ui';

const FAQS: Faq[] = [
  {
    q: 'How do payments and host payouts work?',
    a: 'Online payments are not live yet, so no money is taken in the app for now. You see the price before you book, and the final bill comes from the charger\'s meter readings. Hosts keep 88% of each completed session; the Charge.pk team sends payouts to their bank (Raast) or JazzCash or Easypaisa wallet when they request one.',
  },
  {
    q: 'What happens during load-shedding?',
    a: 'Chargers with backup power (shown on the listing) can keep charging during power cuts. Without backup, charging stops while the power is out. You only pay for the energy the meter shows was delivered; if the outage spoils your booking, report it from the booking.',
  },
  {
    q: 'A petrol or diesel car is blocking the bay. What should I do?',
    a: 'Message the host from your booking first. If it is not sorted out, report it from the booking (add a photo if you can) and our team will follow up with you and the host.',
  },
  {
    q: 'What does the 12% platform fee cover?',
    a: 'Drivers pay the host\'s listed prices. Charge.pk keeps 12% of each completed session from the host\'s share, which pays for running the platform, verification and support.',
  },
  {
    q: 'Can I charge a car with a GB/T or 3-pin plug?',
    a: 'Yes. Charge.pk supports Type 2, CCS 2, GB/T (used by many Chinese EVs such as BYD and Changan) and 3-pin wall plugs. Add your car in the Garage tab and the map shows only chargers that fit it.',
  },
  {
    q: 'How do gate passes work in DHA, Bahria and other gated societies?',
    a: "Once the host has accepted your booking, the exact address and the host's access instructions (such as a gate code or which gate to use) appear in the booking 2 hours before it starts. You can message the host from the booking at any time.",
  },
  {
    q: 'How are hosts and listings checked?',
    a: 'Every listing is reviewed by the Charge.pk team before drivers can see it, using the host\'s CNIC, a recent utility bill and photos of the installation. Every account is tied to a verified Pakistani mobile number.',
  },
];

export default function SupportScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ topic?: string; bookingId?: string }>();
  const user = useAppStore((s) => s.user);
  const contact = useContactActions();
  const deletion = params.topic === 'account-deletion';

  const emailDeletion = () =>
    contact.email({
      subject: 'Account deletion request',
      body: `Please delete my Charge.pk account and personal data.\n\nName: ${user?.name ?? ''}\nPhone: ${user?.phone ?? ''}\nAccount ID: ${user?.id ?? ''}`,
    });

  return (
    <Screen header={<TopBar back title={sentenceCase(t('support.title'))} />}>
      <Stack gap="xxl">
        {deletion ? (
          <Card variant="outlined">
            <Stack gap="md">
              <Row gap="sm">
                <Icon name="person-remove-outline" size="md" tone="danger" />
                <Text variant="title3" accessibilityRole="header">
                  Deleting your account
                </Text>
              </Row>
              <Text variant="callout" tone="secondary">
                Our support team handles deletion requests for now, so nothing is removed until they confirm with you. Send the request
                with the form below or by email. Please withdraw any payout balance and finish or cancel upcoming bookings first.
              </Text>
              <Button title={`Email ${CONTACT.supportEmail}`} icon="mail-outline" variant="outline" onPress={emailDeletion} fullWidth />
            </Stack>
          </Card>
        ) : null}

        <ListGroup title="Contact us">
          <ListItem
            icon="call-outline"
            iconTone="primary"
            title="Call the helpline"
            subtitle={CONTACT.helplineDisplay}
            onPress={contact.call}
            accessibilityHint="Opens your phone app"
          />
          <ListItem
            icon="logo-whatsapp"
            iconTone="success"
            title="WhatsApp"
            subtitle={formatPhone(CONTACT.whatsappNumber)}
            onPress={() => contact.whatsapp()}
            accessibilityHint="Opens WhatsApp"
          />
          <ListItem
            icon="mail-outline"
            iconTone="info"
            title="Email"
            subtitle={CONTACT.supportEmail}
            onPress={() => contact.email()}
            accessibilityHint="Opens your email app"
          />
          <ListItem
            icon="car-outline"
            iconTone="solar"
            title={sentenceCase(t('support.towingTitle'))}
            subtitle="Stuck with a flat battery on the road? Call us for a flatbed tow."
            onPress={contact.call}
            accessibilityHint="Calls the helpline"
          />
        </ListGroup>

        <Stack gap="md">
          <SectionHeader title={deletion ? 'Send a deletion request' : 'Report a problem'} />
          <ReportProblemForm
            key={deletion ? 'deletion' : 'default'}
            initialTopic={deletion ? 'account_deletion' : null}
            initialDetails={deletion ? 'Please delete my Charge.pk account and personal data.' : ''}
            bookingId={params.bookingId}
          />
        </Stack>

        <Stack gap="md">
          <SectionHeader title={sentenceCase(t('support.faqTitle'))} />
          <FaqList items={FAQS} />
        </Stack>

        <ListGroup title="Policies">
          <ListItem icon="document-text-outline" title="Terms of service" onPress={() => router.push('/legal/terms')} />
          <ListItem icon="shield-checkmark-outline" title="Privacy policy" onPress={() => router.push('/legal/privacy')} />
          <ListItem icon="home-outline" title="Host agreement" onPress={() => router.push('/legal/host-agreement')} />
          <ListItem icon="car-outline" title="Driver guidelines" onPress={() => router.push('/legal/driver-guidelines')} />
        </ListGroup>
      </Stack>
    </Screen>
  );
}
