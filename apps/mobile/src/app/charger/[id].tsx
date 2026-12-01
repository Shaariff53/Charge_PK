import React, { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCharger, useChargers, useCreateBooking, useVehicles } from '@/hooks';
import { useActiveSession } from '@/hooks/useActiveSession';
import { useCreateDispute } from '@/hooks/useDisputes';
import { BookingModal } from '@/components/BookingModal';
import { HostDetailModal } from '@/components/HostDetailModal';
import { InteractiveMap } from '@/components/InteractiveMap';
import { useAppStore } from '@/store/appStore';
import { ENV } from '@/config/env';
import { formatPaisa, type Booking } from '@/types';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  Rating,
  Row,
  Screen,
  SectionHeader,
  Skeleton,
  Stack,
  Text,
  TopBar,
  makeStyles,
  useConfirm,
  useTheme,
  useToast,
} from '@/ui';
import { availability, formatKm, formatKw, isCompatible, publicArea, solarShare } from '@/features/explore/chargerUtils';
import { Callout, FactTile, HostTrustBadges, PhotoCarousel, ReportSheet, ReviewItem, type ReviewData } from '@/features/explore/DetailParts';
import { centerCamera, fuzz } from '@/features/explore/geo';

const FALLBACK_PHOTOS = [
  'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1558441719-8b489c63f771?w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1617788138017-80ad40651399?w=800&auto=format&fit=crop',
];

const FALLBACK_RULES = [
  'Strictly reverse park into the designated EV bay',
  'No smoking or vaping on residential premises',
  'Please do not block the host driveway or entrance gate',
  'Contact host on Charge.pk chat if gate is locked upon arrival',
];

const FALLBACK_REVIEWS: ReviewData[] = [
  { id: 'rev-1', author: 'Zubair Ahmed', vehicle: 'BYD Atto 3', rating: 5, comment: 'Flawless 22kW charging. Host Hamza served hot chai while I waited. Safe neighborhood!', date: '2026-11-15T10:30:00Z' },
  { id: 'rev-2', author: 'Fatima Noor', vehicle: 'Deepal S07', rating: 5, comment: 'Great solar net-metered rate. Clean driveway and long cable easily reached both sides.', date: '2026-11-12T16:45:00Z' },
  { id: 'rev-3', author: 'Ali Raza', vehicle: 'MG4 EV', rating: 4.8, comment: 'Reliable power, no voltage dips even during afternoon peak. Highly recommend.', date: '2026-11-08T09:15:00Z' },
];

const AMENITY: Record<string, { label: string; icon: 'cafe-outline' | 'wifi-outline' | 'business-outline' | 'water-outline' }> = {
  chai: { label: 'Chai', icon: 'cafe-outline' },
  wifi: { label: 'Wi-Fi', icon: 'wifi-outline' },
  prayer_room: { label: 'Prayer room', icon: 'business-outline' },
  restroom: { label: 'Restroom', icon: 'water-outline' },
};

export default function ChargerDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const t = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const confirm = useConfirm();

  const { data: charger, isLoading, isError, refetch } = useCharger(id);
  const { data: allChargers = [] } = useChargers();
  const { data: vehicles = [] } = useVehicles();
  const { startSession } = useActiveSession();
  const createBookingMutation = useCreateBooking();
  const createDispute = useCreateDispute();
  const user = useAppStore((s) => s.user);
  const favorites = useAppStore((state) => state.favorites);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);

  const [bookingVisible, setBookingVisible] = useState(false);
  const [hostVisible, setHostVisible] = useState(false);
  const [reportVisible, setReportVisible] = useState(false);
  const [starting, setStarting] = useState(false);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(driver)/(tabs)/explore'));

  if (isLoading) {
    return (
      <Screen padded={false} safeTop={false}>
        <Skeleton height={248} radius={0} style={{ marginTop: -t.space.sm }} />
        <Stack gap="md" padding="xl">
          <Skeleton height={28} width="75%" />
          <Skeleton height={16} width="50%" />
          <Row gap="sm">
            <Skeleton height={24} width={90} radius={12} />
            <Skeleton height={24} width={110} radius={12} />
          </Row>
          <Row gap="md">
            <Skeleton height={92} width="48%" radius={16} />
            <Skeleton height={92} width="48%" radius={16} />
          </Row>
          <Skeleton height={72} radius={16} />
        </Stack>
      </Screen>
    );
  }

  if (isError || !charger) {
    return (
      <Screen header={<TopBar title="Charger" back={goBack} />}>
        {isError ? (
          <ErrorState title="This charger did not load" onAction={() => refetch()} />
        ) : (
          <EmptyState icon="flash-off-outline" title="This charger is no longer listed" message="The host may have paused or removed it. Find another charger nearby." actionLabel="Back to the map" onAction={() => router.replace('/(driver)/(tabs)/explore')} />
        )}
      </Screen>
    );
  }

  const defaultVehicle = vehicles.find((v) => v.isDefault) || vehicles[0];
  const compatible = isCompatible(charger, defaultVehicle);
  const status = availability(charger);
  const solar = solarShare(charger);
  const isFav = favorites.includes(charger.id);
  const photos = charger.photos && charger.photos.length > 0 ? charger.photos : FALLBACK_PHOTOS;
  const houseRules = charger.houseRules && charger.houseRules.length > 0 ? charger.houseRules : FALLBACK_RULES;
  const reviews: ReviewData[] = charger.reviewsList && charger.reviewsList.length > 0 ? charger.reviewsList : FALLBACK_REVIEWS;
  const hostListings = allChargers.filter((c) => c.hostId === charger.hostId).length;
  const commissionPercent = Math.round(ENV.COMMISSION_RATE * 100);
  const exampleKwh = 20;
  const exampleEnergy = exampleKwh * charger.ratePerKwhPaisa;
  const exampleTotal = exampleEnergy + Math.round(exampleEnergy * ENV.COMMISSION_RATE);
  const area = publicArea(charger);
  const approx = fuzz(charger.coordinates, charger.id);

  const handleInstantCharge = async () => {
    const ok = await confirm({
      title: 'Start charging now?',
      message: `You pay ${formatPaisa(charger.ratePerKwhPaisa)} per kWh for the energy delivered, plus a ${commissionPercent}% platform fee. Stop any time.`,
      confirmLabel: 'Start charging',
      icon: 'flash-outline',
    });
    if (!ok) return;
    setStarting(true);
    try {
      await startSession({
        chargerId: charger.id,
        chargerName: charger.name,
        hostName: charger.hostName,
        driverId: user?.id || 'usr-901',
        vehicleName: defaultVehicle ? `${defaultVehicle.make} ${defaultVehicle.model}` : 'EV Vehicle',
        ratePerKwhPaisa: charger.ratePerKwhPaisa,
        solarPercentage: charger.solarPercentage,
        powerKw: charger.powerKw,
      });
      router.replace('/(driver)/(tabs)/charge');
    } catch (err: unknown) {
      toast({ message: err instanceof Error ? err.message : 'Could not start charging. Try again.', tone: 'danger' });
    } finally {
      setStarting(false);
    }
  };

  const handleConfirmBooking = async (booking: Booking) => {
    await createBookingMutation.mutateAsync(booking);
    router.replace('/(driver)/(tabs)/bookings');
  };

  const footer = (
    <Row gap="lg" style={styles.footer}>
      <Stack flex={1} gap="xxs">
        <Row gap="xs" align="flex-end">
          <Text variant="title2" tabular>
            {formatPaisa(charger.ratePerKwhPaisa)}
          </Text>
          <Text variant="subhead" tone="secondary" style={styles.perUnit}>
            per kWh
          </Text>
        </Row>
        <Text variant="caption" tone="tertiary" numberOfLines={1}>
          + {commissionPercent}% platform fee, nothing else
        </Text>
      </Stack>
      <Button title="Book" icon="calendar-outline" size="lg" onPress={() => setBookingVisible(true)} style={styles.bookButton} />
    </Row>
  );

  return (
    <Screen padded={false} safeTop={false} footer={footer}>
      <View style={styles.hero}>
        <PhotoCarousel photos={photos} name={charger.name} />
        <View style={[styles.heroBar, { top: insets.top + t.space.sm }]} pointerEvents="box-none">
          <IconButton icon="arrow-back" variant="outline" accessibilityLabel="Go back" onPress={goBack} />
          <Row gap="sm">
            <IconButton
              icon={isFav ? 'heart' : 'heart-outline'}
              tone={isFav ? 'danger' : 'default'}
              variant="outline"
              selected={isFav}
              accessibilityLabel={isFav ? 'Remove from saved' : 'Save charger'}
              onPress={() => {
                toggleFavorite(charger.id);
                toast({ message: isFav ? 'Removed from saved chargers' : 'Saved. Find it under the Saved filter.', tone: isFav ? 'neutral' : 'success' });
              }}
            />
            <IconButton icon="flag-outline" variant="outline" accessibilityLabel="Report this listing" onPress={() => setReportVisible(true)} />
          </Row>
        </View>
      </View>

      <Stack gap="xxxl" style={styles.body}>
        {/* Title */}
        <Stack gap="sm">
          <Text variant="title1" accessibilityRole="header">
            {charger.name}
          </Text>
          <Row gap="xs" wrap>
            <Rating value={charger.rating} count={charger.reviewCount} size="md" />
            <Text variant="subhead" tone="tertiary">
              ·
            </Text>
            <Text variant="subhead" tone="secondary">
              {area}
            </Text>
            <Text variant="subhead" tone="tertiary">
              ·
            </Text>
            <Text variant="subhead" tone="secondary" tabular>
              {formatKm(charger.distanceKm)} away
            </Text>
          </Row>
          <Row gap="xs" wrap style={styles.badges}>
            <Badge label={status.label} tone={status.tone} dot size="md" />
            {charger.isVerified ? <Badge label="Verified" tone="primary" icon="shield-checkmark" size="md" /> : null}
            {charger.instantBook ? <Badge label="Instant booking" tone="success" icon="flash" size="md" /> : null}
          </Row>
        </Stack>

        {/* Compatibility */}
        {defaultVehicle ? (
          compatible ? (
            <Callout tone="success" icon="checkmark-circle" title={`Works with your ${defaultVehicle.make} ${defaultVehicle.model}`} message={`This charger has a ${charger.connectorType} connector, which fits your car.`} />
          ) : (
            <Callout
              tone="warning"
              icon="alert-circle"
              title={`Needs an adapter for your ${defaultVehicle.make} ${defaultVehicle.model}`}
              message={`Your car uses ${defaultVehicle.connectorType}; this charger has ${charger.connectorType}. Only book if you carry an adapter.`}
            />
          )
        ) : (
          <Callout tone="info" icon="car-sport-outline" title="Add your car to check it fits" message="We compare connectors so you never arrive at a charger you cannot use.">
            <Button title="Add a vehicle" variant="ghost" size="sm" onPress={() => router.push('/(driver)/(tabs)/garage')} style={styles.inlineAction} />
          </Callout>
        )}

        {/* Key facts */}
        <Stack gap="md">
          <SectionHeader title="Key facts" />
          <View style={styles.facts}>
            <FactTile icon="flash-outline" label="Power" value={formatKw(charger.powerKw)} />
            <FactTile icon="git-commit-outline" label="Connector" value={charger.connectorType} />
            <FactTile icon="pricetag-outline" label="Price" value={`${formatPaisa(charger.ratePerKwhPaisa)} / kWh`} />
            <FactTile icon="sunny-outline" label="Solar share" value={solar !== null ? `${solar}%` : 'Grid only'} tone="solar" />
          </View>
        </Stack>

        {/* Charge now */}
        {charger.available ? (
          <Card variant="filled">
            <Row gap="md">
              <View style={styles.nowIcon}>
                <Icon name="flash" size="md" tone="primary" />
              </View>
              <Stack flex={1} gap="xxs">
                <Text variant="label">Already parked here?</Text>
                <Text variant="footnote" tone="secondary">
                  Start a session now and pay only for the energy you use.
                </Text>
              </Stack>
              <Button title="Start" variant="secondary" size="sm" loading={starting} onPress={handleInstantCharge} />
            </Row>
          </Card>
        ) : null}

        {/* Host */}
        <Stack gap="md">
          <SectionHeader title="Your host" />
          <Card onPress={() => setHostVisible(true)} accessibilityLabel={`Hosted by ${charger.hostName}. View host profile`}>
            <Row gap="md">
              <Avatar name={charger.hostName} uri={charger.avatar} size={56} />
              <Stack flex={1} gap="xs">
                <Text variant="bodyStrong">{charger.hostName}</Text>
                <Text variant="footnote" tone="secondary">
                  Hosting since {new Date(charger.createdAt).getFullYear()}
                  {hostListings > 1 ? ` · ${hostListings} chargers` : ''}
                </Text>
                <HostTrustBadges verified={charger.isVerified} instantBook={charger.instantBook} />
              </Stack>
              <Icon name="chevron-forward" size="md" tone="tertiary" />
            </Row>
          </Card>
        </Stack>

        {/* Location */}
        <Stack gap="md">
          <SectionHeader title="Location" />
          <View style={styles.miniMap}>
            <InteractiveMap
              interactive={false}
              approximateArea={{ center: approx, radiusKm: 0.45 }}
              initialCamera={(_size, i) => centerCamera(approx, 0.011, i)}
              accessibilityLabel={`Approximate location in ${area}`}
            />
          </View>
          <Row gap="sm">
            <Icon name="location-outline" size="md" tone="secondary" />
            <Text variant="body" style={styles.flex1}>
              {area}
            </Text>
            <Text variant="subhead" tone="secondary" tabular>
              {formatKm(charger.distanceKm)} away
            </Text>
          </Row>
          <Callout
            icon="lock-closed-outline"
            title="Exact address after approval"
            message={`${charger.hostName} shares the house number, gate code and directions ${charger.instantBook ? 'as soon as you book' : 'once your booking is approved'}.`}
          />
        </Stack>

        {/* Access and amenities */}
        <Stack gap="md">
          <SectionHeader title="Access and amenities" />
          <Stack gap="lg">
            <Row gap="md" align="flex-start">
              <Icon name="car-outline" size="md" tone="secondary" />
              <Text variant="callout" style={styles.flex1}>
                {charger.parkingInfo}
              </Text>
            </Row>
            {charger.bufferMinutes ? (
              <Row gap="md" align="flex-start">
                <Icon name="time-outline" size="md" tone="secondary" />
                <Text variant="callout" style={styles.flex1}>
                  {charger.bufferMinutes} minutes are kept free between bookings, so you are never rushed.
                </Text>
              </Row>
            ) : null}
            {charger.isSmartOcpp ? (
              <Row gap="md" align="flex-start">
                <Icon name="pulse-outline" size="md" tone="secondary" />
                <Text variant="callout" style={styles.flex1}>
                  Smart charger: you see live power and energy readings in the app.
                </Text>
              </Row>
            ) : null}
            {solar !== null ? (
              <Row gap="md" align="flex-start">
                <Icon name="sunny-outline" size="md" tone="solar" />
                <Text variant="callout" style={styles.flex1}>
                  About {solar}% of the energy comes from rooftop solar{charger.powerGrid ? ` (${charger.powerGrid})` : ''}.
                </Text>
              </Row>
            ) : null}
            {charger.amenities && charger.amenities.length > 0 ? (
              <Row gap="xs" wrap>
                {charger.amenities.map((a) => (
                  <Badge key={a} label={AMENITY[a]?.label ?? a} icon={AMENITY[a]?.icon} size="md" />
                ))}
              </Row>
            ) : null}
          </Stack>
        </Stack>

        {/* House rules */}
        <Stack gap="md">
          <SectionHeader title="House rules" />
          <Stack gap="md">
            {houseRules.map((rule) => (
              <Row key={rule} gap="md" align="flex-start">
                <Icon name="checkmark-circle-outline" size="md" tone="success" />
                <Text variant="callout" style={styles.flex1}>
                  {rule}
                </Text>
              </Row>
            ))}
          </Stack>
        </Stack>

        {/* Pricing */}
        <Stack gap="md">
          <SectionHeader title="What you pay" />
          <Card>
            <Stack gap="md">
              <Row justify="space-between">
                <Text variant="callout" tone="secondary">
                  Energy
                </Text>
                <Text variant="label" tabular>
                  {formatPaisa(charger.ratePerKwhPaisa)} per kWh
                </Text>
              </Row>
              <Row justify="space-between">
                <Text variant="callout" tone="secondary">
                  Platform fee
                </Text>
                <Text variant="label" tabular>
                  {commissionPercent}% of energy
                </Text>
              </Row>
              <Row justify="space-between">
                <Text variant="callout" tone="secondary">
                  Idle fee after your slot
                </Text>
                <Text variant="label" tabular>
                  {formatPaisa(charger.unattendedFeePaisa)} per hour
                </Text>
              </Row>
              <Divider />
              <Text variant="footnote" tone="secondary">
                Example: {exampleKwh} kWh costs {formatPaisa(exampleTotal)} in total. You see the full breakdown before you pay.
              </Text>
            </Stack>
          </Card>
        </Stack>

        {/* About */}
        <Stack gap="md">
          <SectionHeader title="About this charger" />
          <Text variant="body" tone="secondary">
            {charger.description}
          </Text>
        </Stack>

        {/* Reviews */}
        <Stack gap="lg">
          <SectionHeader title="Reviews" />
          <Row gap="md">
            <Text variant="display" tabular>
              {charger.rating.toFixed(1)}
            </Text>
            <Stack gap="xxs">
              <Row gap="xxs">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Icon key={n} name={n <= Math.round(charger.rating) ? 'star' : 'star-outline'} size="sm" color={t.colors.solar} />
                ))}
              </Row>
              <Text variant="footnote" tone="secondary">
                {charger.reviewCount} reviews from drivers
              </Text>
            </Stack>
          </Row>
          <Stack gap="xl">
            {reviews.map((r, i) => (
              <React.Fragment key={r.id}>
                {i > 0 ? <Divider /> : null}
                <ReviewItem review={r} hostName={charger.hostName} />
              </React.Fragment>
            ))}
          </Stack>
        </Stack>

        <Button title="Report this listing" icon="flag-outline" variant="ghost" onPress={() => setReportVisible(true)} style={styles.report} />
      </Stack>

      <BookingModal charger={charger} vehicles={vehicles} visible={bookingVisible} onClose={() => setBookingVisible(false)} onConfirmBooking={handleConfirmBooking} />
      <HostDetailModal
        charger={charger}
        hostChargerCount={hostListings}
        visible={hostVisible}
        onClose={() => setHostVisible(false)}
        onBook={() => {
          setHostVisible(false);
          setBookingVisible(true);
        }}
      />
      <ReportSheet
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        submitting={createDispute.isPending}
        onSubmit={async (r, details) => {
          try {
            await createDispute.mutateAsync({
              chargerId: charger.id,
              reason: r.reason,
              description: details ? `${r.label}. ${details}` : r.label,
              photos: [],
              contactPhone: user?.phone ?? '',
            });
            setReportVisible(false);
            toast({ message: 'Thanks for the report. Our team will check this listing within 2 hours.', tone: 'success' });
          } catch (err: unknown) {
            toast({ message: err instanceof Error ? err.message : 'Could not send the report. Try again.', tone: 'danger' });
          }
        }}
      />
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  hero: { marginTop: -t.space.sm },
  footer: { paddingHorizontal: t.layout.screenPadding },
  heroBar: { position: 'absolute', left: t.space.lg, right: t.space.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  body: { paddingHorizontal: t.layout.screenPadding, paddingTop: t.space.xxl },
  badges: { marginTop: t.space.xs },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.md },
  nowIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: t.colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  miniMap: { height: 168, borderRadius: t.radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: t.colors.border },
  flex1: { flex: 1 },
  inlineAction: { alignSelf: 'flex-start', marginLeft: -t.space.md, marginTop: t.space.xs },
  perUnit: { paddingBottom: 3 },
  bookButton: { minWidth: 140 },
  report: { alignSelf: 'center' },
}));
