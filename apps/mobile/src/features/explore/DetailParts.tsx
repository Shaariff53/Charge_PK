import React, { useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View } from 'react-native';
import type { DisputeReason } from '@/types';
import { Avatar, Badge, Button, Icon, IconButton, Row, Sheet, Stack, Text, TextField, makeStyles, useTheme, type BadgeTone, type IconName } from '@/ui';

/* ---------- Callout: a tinted message box (the kit has no banner component) ---------- */

export function Callout({
  tone = 'neutral',
  icon,
  title,
  message,
  children,
}: {
  tone?: BadgeTone;
  icon: IconName;
  title: string;
  message?: string;
  children?: React.ReactNode;
}) {
  const t = useTheme();
  const bg = { neutral: t.colors.surfaceMuted, primary: t.colors.primarySoft, success: t.colors.successSoft, warning: t.colors.warningSoft, danger: t.colors.dangerSoft, info: t.colors.infoSoft, solar: t.colors.solarSoft }[tone];
  const fg = { neutral: t.colors.textSecondary, primary: t.colors.primarySoftText, success: t.colors.success, warning: t.colors.warning, danger: t.colors.danger, info: t.colors.info, solar: t.colors.solar }[tone];
  return (
    <View style={{ flexDirection: 'row', gap: t.space.md, padding: t.space.lg, borderRadius: t.radius.lg, backgroundColor: bg }}>
      <Icon name={icon} size="md" color={fg} />
      <Stack flex={1} gap="xxs">
        <Text variant="label" style={{ color: tone === 'neutral' ? t.colors.text : fg }}>
          {title}
        </Text>
        {message ? (
          <Text variant="footnote" tone="secondary">
            {message}
          </Text>
        ) : null}
        {children}
      </Stack>
    </View>
  );
}

/* ---------- Key fact tile ---------- */

export function FactTile({ icon, label, value, tone = 'primary' }: { icon: IconName; label: string; value: string; tone?: 'primary' | 'solar' | 'success' }) {
  const t = useTheme();
  const styles = useStyles();
  const color = tone === 'solar' ? t.colors.solar : tone === 'success' ? t.colors.success : t.colors.primary;
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <Icon name={icon} size="md" color={color} />
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
      <Text variant="bodyStrong" tabular numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

/* ---------- Photo carousel ---------- */

export function PhotoCarousel({ photos, name, height = 248 }: { photos: string[]; name: string; height?: number }) {
  const t = useTheme();
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const go = (i: number) => {
    const next = Math.max(0, Math.min(photos.length - 1, i));
    ref.current?.scrollTo({ x: next * width, animated: true });
    setIndex(next);
  };
  if (photos.length === 0) {
    return (
      <View style={[styles.carousel, { height, alignItems: 'center', justifyContent: 'center', gap: t.space.sm }]} accessibilityLabel={`No photos of ${name} yet`}>
        <Icon name="image-outline" size="xl" tone="tertiary" />
        <Text variant="footnote" tone="tertiary">
          No photos yet
        </Text>
      </View>
    );
  }
  return (
    <View style={[styles.carousel, { height }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <ScrollView
          ref={ref}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          accessibilityLabel={`Photos of ${name}`}
        >
          {photos.map((uri, i) => (
            <Image key={uri} source={{ uri }} style={{ width, height, backgroundColor: t.colors.surfaceMuted }} resizeMode="cover" accessibilityLabel={`Photo ${i + 1} of ${photos.length}`} />
          ))}
        </ScrollView>
      ) : null}
      {Platform.OS === 'web' && photos.length > 1 ? (
        <>
          {index > 0 ? <IconButton icon="chevron-back" variant="outline" size={36} accessibilityLabel="Previous photo" onPress={() => go(index - 1)} style={[styles.arrow, { left: t.space.md }]} /> : null}
          {index < photos.length - 1 ? <IconButton icon="chevron-forward" variant="outline" size={36} accessibilityLabel="Next photo" onPress={() => go(index + 1)} style={[styles.arrow, { right: t.space.md }]} /> : null}
        </>
      ) : null}
      {photos.length > 1 ? (
        <View style={styles.dots} pointerEvents="none">
          {photos.map((uri, i) => (
            <View key={uri} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* ---------- Review ---------- */

export interface ReviewData {
  id: string;
  author: string;
  vehicle: string;
  rating: number;
  comment: string;
  date: string;
  hostReply?: { replyText: string; repliedAt: string };
}

const formatDate = (iso: string) => {
  try {
    return new Intl.DateTimeFormat('en-PK', { timeZone: 'Asia/Karachi', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso));
  } catch {
    return iso;
  }
};

export function ReviewItem({ review, hostName }: { review: ReviewData; hostName: string }) {
  const t = useTheme();
  const styles = useStyles();
  return (
    <Stack gap="sm">
      <Row gap="md">
        <Avatar name={review.author} size={40} />
        <Stack flex={1} gap="xxs">
          <Row gap="sm" justify="space-between">
            <Text variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>
              {review.author}
            </Text>
            <Text variant="caption" tone="tertiary">
              {formatDate(review.date)}
            </Text>
          </Row>
          <Row gap="sm">
            <View style={{ flexDirection: 'row', gap: 2 }} accessible accessibilityLabel={`${review.rating} out of 5 stars`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Icon key={n} name={n <= Math.round(review.rating) ? 'star' : 'star-outline'} size="xs" color={n <= Math.round(review.rating) ? t.colors.solar : t.colors.borderStrong} />
              ))}
            </View>
            <Text variant="footnote" tone="tertiary" numberOfLines={1} style={{ flexShrink: 1 }}>
              {review.vehicle}
            </Text>
          </Row>
        </Stack>
      </Row>
      <Text variant="callout" tone="secondary">
        {review.comment}
      </Text>
      {review.hostReply ? (
        <View style={styles.reply}>
          <Text variant="caption" tone="primary">
            Reply from {hostName}
          </Text>
          <Text variant="footnote" tone="secondary">
            {review.hostReply.replyText}
          </Text>
        </View>
      ) : null}
    </Stack>
  );
}

/* ---------- Report a listing ---------- */

export const REPORT_REASONS: { label: string; reason: DisputeReason }[] = [
  { label: 'Wrong location or map pin', reason: 'other' },
  { label: 'Charger broken or no power', reason: 'charger_broken_power_cut' },
  { label: 'Host unreachable or access refused', reason: 'host_unavailable_access_denied' },
  { label: 'Price is different from the listing', reason: 'billing_paisa_discrepancy' },
  { label: 'Safety or electrical hazard', reason: 'safety_hazard_cable_damage' },
];

export function ReportSheet({
  visible,
  onClose,
  onSubmit,
  submitting,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (reason: (typeof REPORT_REASONS)[number], details: string) => void;
  submitting: boolean;
}) {
  const t = useTheme();
  const styles = useStyles();
  const [choice, setChoice] = useState<number | null>(null);
  const [details, setDetails] = useState('');
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Report this listing"
      subtitle="Our team reviews every report."
      footer={
        <Button
          title="Send report"
          variant="danger"
          fullWidth
          disabled={choice === null}
          loading={submitting}
          onPress={() => choice !== null && onSubmit(REPORT_REASONS[choice]!, details.trim())}
        />
      }
    >
      <View accessibilityRole="radiogroup" accessibilityLabel="What is wrong?" style={{ gap: t.space.xs }}>
        {REPORT_REASONS.map((r, i) => {
          const on = choice === i;
          return (
            <Pressable
              key={r.label}
              onPress={() => setChoice(i)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && { backgroundColor: t.colors.pressed }]}
            >
              <Icon name={on ? 'radio-button-on' : 'radio-button-off'} size="md" tone={on ? 'primary' : 'tertiary'} />
              <Text variant="body" weight={on ? 'semibold' : 'regular'} style={{ flex: 1 }}>
                {r.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <TextField label="What happened?" optional multiline value={details} onChangeText={setDetails} placeholder="Anything that helps us check, e.g. the time you arrived" />
    </Sheet>
  );
}

export function HostTrustBadges({ verified, instantBook }: { verified: boolean; instantBook?: boolean }) {
  return (
    <Row gap="xs" wrap>
      {verified ? <Badge label="Verified host" tone="primary" icon="shield-checkmark" /> : <Badge label="Not verified yet" icon="shield-outline" />}
      {instantBook ? <Badge label="Instant booking" tone="success" icon="flash" /> : <Badge label="Host approves requests" icon="checkmark-done-outline" />}
    </Row>
  );
}

const useStyles = makeStyles((t) => ({
  fact: {
    flexBasis: '47%',
    flexGrow: 1,
    gap: t.space.xs,
    padding: t.space.lg,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  carousel: { backgroundColor: t.colors.surfaceMuted, overflow: 'hidden' },
  arrow: { position: 'absolute', top: '50%', marginTop: -18 },
  dots: { position: 'absolute', bottom: t.space.md, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: t.space.xs },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: t.colors.textOnDark, opacity: 0.6, ...t.elevation(1) },
  dotOn: { opacity: 1, width: 18 },
  reply: { marginLeft: 52, padding: t.space.md, borderRadius: t.radius.md, backgroundColor: t.colors.surfaceMuted, gap: t.space.xxs },
  option: { flexDirection: 'row', alignItems: 'center', gap: t.space.md, minHeight: 52, paddingHorizontal: t.space.md, borderRadius: t.radius.md },
  optionOn: { backgroundColor: t.colors.primarySoft },
}));
