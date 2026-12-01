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
    a: 'When you book, your payment is held by Charge.pk until the session is complete. The host then receives their share (88%) through Raast directly into their bank account (Meezan, HBL, Bank Alfalah and others) or their JazzCash or Easypaisa wallet.',
  },
  {
    q: 'What happens during load-shedding?',
    a: 'Chargers marked "Solar net-metered" or "Solar + battery backup" keep charging during daytime sun or from battery storage during power cuts. Chargers without backup pause automatically, and any unused amount is refunded.',
  },
  {
    q: 'A petrol or diesel car is blocking the bay. What should I do?',
    a: 'Report it from your booking, or with the form above, and add a photo if you can. We contact the host to clear the bay. If it cannot be cleared within 15 minutes, your booking is refunded in full and we point you to the nearest available charger.',
  },
  {
    q: 'What does the 12% platform fee cover?',
    a: 'Charge.pk charges a 12% service fee on completed sessions. It pays for host damage protection, roadside help, Raast payment fees and running the app. The full price, including this fee, is shown before you pay.',
  },
  {
    q: 'Can I charge a car with a GB/T or 3-pin plug?',
    a: 'Yes. Charge.pk supports Type 2, CCS 2, GB/T (used by many Chinese EVs such as BYD and Changan) and 3-pin wall plugs. Add your car in the Garage tab and the map shows only chargers that fit it.',
  },
  {
    q: 'How do gate passes work in DHA, Bahria and other gated societies?',
    a: "Once the host approves your booking, the exact address and a 6-digit gate PIN appear in the booking. Hosts can also register your number plate with their society's security gate.",
  },
  {
    q: 'How does host damage protection work?',
    a: 'Every listed charger is covered up to Rs 500,000 against electrical surge damage or driveway accidents during verified bookings. All drivers are verified with a CNIC and a registered mobile number.',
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
