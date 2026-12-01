import React from 'react';
import { View } from 'react-native';
import { type HostCharger } from '@/types';
import { Avatar, Button, Divider, Icon, Rating, Row, Sheet, Stack, Text, makeStyles, type IconName } from '@/ui';
import { HostTrustBadges } from '@/features/explore/DetailParts';
import { paymentLabel } from '@/features/explore/chargerUtils';

interface HostDetailModalProps {
  charger: HostCharger | null;
  visible: boolean;
  onClose: () => void;
  onBook?: (charger: HostCharger) => void;
  /** How many chargers this host lists. */
  hostChargerCount?: number;
}

function TrustRow({ icon, title, detail, ok = true }: { icon: IconName; title: string; detail: string; ok?: boolean }) {
  const styles = useStyles();
  return (
    <Row gap="md" align="flex-start">
      <View style={[styles.trustIcon, ok ? styles.trustOk : styles.trustNeutral]}>
        <Icon name={icon} size="md" tone={ok ? 'success' : 'secondary'} />
      </View>
      <Stack flex={1} gap="xxs">
        <Text variant="label">{title}</Text>
        <Text variant="footnote" tone="secondary">
          {detail}
        </Text>
      </Stack>
    </Row>
  );
}

/** The host's profile and trust signals, in a bottom sheet. */
export const HostDetailModal: React.FC<HostDetailModalProps> = ({ charger, visible, onClose, onBook, hostChargerCount }) => {
  const styles = useStyles();
  if (!charger) return null;
  const since = new Date(charger.createdAt).getFullYear();

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Host profile"
      footer={onBook ? <Button title={`Book ${charger.name}`} icon="calendar-outline" fullWidth onPress={() => onBook(charger)} /> : undefined}
    >
      <Stack gap="md" align="center" style={styles.top}>
        <Avatar name={charger.hostName} uri={charger.avatar} size={88} />
        <Stack gap="xxs" align="center">
          <Text variant="title2" accessibilityRole="header">
            {charger.hostName}
          </Text>
          <Text variant="subhead" tone="secondary">
            Hosting on Charge.pk since {since}
          </Text>
        </Stack>
        <HostTrustBadges verified={charger.isVerified} instantBook={charger.instantBook} />
      </Stack>

      <Row style={styles.stats}>
        <Stack flex={1} gap="xxs" align="center">
          <Rating value={charger.rating} size="md" />
          <Text variant="caption" tone="secondary">
            Rating
          </Text>
        </Stack>
        <Divider vertical />
        <Stack flex={1} gap="xxs" align="center">
          <Text variant="bodyStrong" tabular>
            {charger.reviewCount}
          </Text>
          <Text variant="caption" tone="secondary">
            Reviews
          </Text>
        </Stack>
        <Divider vertical />
        <Stack flex={1} gap="xxs" align="center">
          <Text variant="bodyStrong" tabular>
            {hostChargerCount ?? 1}
          </Text>
          <Text variant="caption" tone="secondary">
            {(hostChargerCount ?? 1) === 1 ? 'Charger' : 'Chargers'}
          </Text>
        </Stack>
      </Row>

      <Stack gap="lg">
        <Text variant="title3" accessibilityRole="header">
          Why you can trust this host
        </Text>
        <TrustRow
          icon="id-card-outline"
          ok={charger.isVerified}
          title={charger.isVerified ? 'Identity and charger verified' : 'Verification in progress'}
          detail={charger.isVerified ? 'CNIC, utility bill and charger photos checked by the Charge.pk team.' : 'This host has not finished verification yet.'}
        />
        <TrustRow icon="star-outline" title={`${charger.rating.toFixed(1)} from ${charger.reviewCount} drivers`} detail="Only drivers who completed a session can leave a review." />
        <TrustRow icon="chatbubbles-outline" title="Help if something goes wrong" detail="Report a problem from the listing or your booking. Our team reviews reports within 2 hours." />
        <TrustRow
          icon="wallet-outline"
          title="Pay in the app"
          detail={`Accepts ${charger.acceptedPayments.map(paymentLabel).join(', ')}. Never pay cash or outside the app.`}
        />
      </Stack>
    </Sheet>
  );
};

const useStyles = makeStyles((t) => ({
  top: { paddingTop: t.space.sm },
  stats: { paddingVertical: t.space.lg, borderRadius: t.radius.lg, backgroundColor: t.colors.surfaceMuted },
  trustIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  trustOk: { backgroundColor: t.colors.successSoft },
  trustNeutral: { backgroundColor: t.colors.surfaceMuted },
}));
