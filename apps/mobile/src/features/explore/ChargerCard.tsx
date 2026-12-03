import React from 'react';
import { View } from 'react-native';
import { formatPaisa, type EVVehicle, type HostCharger } from '@/types';
import { Badge, Card, Icon, Rating, Row, Skeleton, Stack, Text, makeStyles, useTheme } from '@/ui';
import { availability, formatKm, formatKw, hasDistance, isCompatible, publicArea } from './chargerUtils';

export interface ChargerCardProps {
  charger: HostCharger;
  /** Negative when the phone's location is not known (no distance is shown). */
  distanceKm: number;
  vehicle?: EVVehicle;
  selected?: boolean;
  onPress: () => void;
}

/** One charger in the results: name, distance, status, power, price, solar share and rating. */
export function ChargerCard({ charger, distanceKm, vehicle, selected, onPress }: ChargerCardProps) {
  const t = useTheme();
  const styles = useStyles();
  const status = availability(charger);
  const solar = !!charger.isSolarNetMetered;
  const plugs = (charger.connectors ?? [charger.connectorType]).join(', ');
  const fits = isCompatible(charger, vehicle);
  const price = formatPaisa(charger.ratePerKwhPaisa);

  return (
    <Card
      onPress={onPress}
      padding="lg"
      style={[styles.card, selected && styles.selected]}
      accessibilityLabel={[
        charger.name,
        status.label,
        hasDistance(distanceKm) ? `${formatKm(distanceKm)} away` : null,
        `${formatKw(charger.powerKw)} ${plugs}`,
        `${price} per kilowatt hour`,
        solar ? 'solar powered' : null,
        charger.reviewCount > 0 ? `rated ${charger.rating.toFixed(1)}` : 'new listing',
        fits ? null : `does not fit your ${vehicle?.make ?? 'car'}`,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint="Opens the charger details"
    >
      <Stack gap="md">
        <Row gap="md" align="flex-start">
          <View style={[styles.tile, { backgroundColor: solar ? t.colors.solarSoft : t.colors.primarySoft }]}>
            <Icon name={solar ? 'sunny-outline' : 'flash-outline'} size="lg" color={solar ? t.colors.solar : t.colors.primarySoftText} />
          </View>
          <Stack flex={1} gap="xxs">
            <Row gap="sm" align="flex-start">
              <Text variant="bodyStrong" numberOfLines={2} style={styles.name}>
                {charger.name}
              </Text>
              <View style={styles.price}>
                <Text variant="bodyStrong" tabular>
                  {price}
                </Text>
                <Text variant="caption" tone="tertiary">
                  per kWh
                </Text>
              </View>
            </Row>
            <Row gap="xs">
              {charger.reviewCount > 0 ? (
                <Rating value={charger.rating} count={charger.reviewCount} />
              ) : (
                <Text variant="footnote" tone="primary" weight="semibold">
                  New
                </Text>
              )}
              {hasDistance(distanceKm) ? (
                <>
                  <Text variant="footnote" tone="tertiary">
                    ·
                  </Text>
                  <Text variant="footnote" tone="secondary" tabular>
                    {formatKm(distanceKm)} away
                  </Text>
                </>
              ) : null}
            </Row>
            <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.area}>
              {publicArea(charger)}
            </Text>
          </Stack>
        </Row>
        <Row gap="xs" wrap>
          <Badge label={status.label} tone={status.tone} dot />
          <Badge label={`${formatKw(charger.powerKw)} · ${plugs}`} icon="flash-outline" />
          {solar ? <Badge label="Solar" tone="solar" icon="sunny-outline" /> : null}
          {!fits ? <Badge label="Does not fit your car" tone="warning" icon="alert-circle-outline" /> : null}
        </Row>
      </Stack>
    </Card>
  );
}

export function ChargerCardSkeleton() {
  const styles = useStyles();
  return (
    <Card padding="lg" style={styles.card}>
      <Stack gap="md">
        <Row gap="md" align="flex-start">
          <Skeleton width={48} height={48} radius={12} />
          <Stack flex={1} gap="sm">
            <Skeleton height={18} width="70%" />
            <Skeleton height={14} width="45%" />
          </Stack>
        </Row>
        <Row gap="xs">
          <Skeleton height={24} width={84} radius={12} />
          <Skeleton height={24} width={110} radius={12} />
          <Skeleton height={24} width={80} radius={12} />
        </Row>
      </Stack>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  card: { borderColor: t.colors.border },
  selected: { borderColor: t.colors.primary, borderWidth: 2, padding: t.space.lg - 1 },
  tile: { width: 48, height: 48, borderRadius: t.radius.md, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1 },
  price: { alignItems: 'flex-end' },
  area: { flexShrink: 1 },
}));
