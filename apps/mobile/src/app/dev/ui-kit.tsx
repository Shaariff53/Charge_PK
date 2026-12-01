import React, { useState } from 'react';
import { Redirect } from 'expo-router';
import { useAppStore } from '@/store/appStore';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  EmptyState,
  IconButton,
  ListItem,
  OtpInput,
  PhoneField,
  ProgressBar,
  Rating,
  Row,
  Screen,
  SectionHeader,
  SegmentedControl,
  Select,
  Sheet,
  Skeleton,
  Stack,
  StepIndicator,
  Stepper,
  Switch,
  Text,
  TextField,
  TopBar,
  useConfirm,
  useToast,
} from '@/ui';

/** Development-only gallery of every UI kit component, for visual review in both themes. */
export default function UiKitGallery() {
  const pref = useAppStore((s) => s.themePreference);
  const setPref = useAppStore((s) => s.setThemePreference);
  const confirm = useConfirm();
  const toast = useToast();
  const [phone, setPhone] = useState('3001234567');
  const [code, setCode] = useState('12');
  const [city, setCity] = useState<string>('Lahore');
  const [chip, setChip] = useState('all');
  const [seg, setSeg] = useState<'up' | 'past'>('up');
  const [on, setOn] = useState(true);
  const [rate, setRate] = useState(65);
  const [sheet, setSheet] = useState(false);

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <Screen
      header={<TopBar title="UI kit" actions={<IconButton icon="notifications-outline" accessibilityLabel="Notifications" badge />} />}
      footer={<Button title="Book this charger" icon="flash" fullWidth onPress={() => toast({ message: 'Booking requested', tone: 'success' })} />}
    >
      <Stack gap="xxl">
        <SegmentedControl
          accessibilityLabel="Theme"
          options={[
            { label: 'System', value: 'system' },
            { label: 'Light', value: 'light' },
            { label: 'Dark', value: 'dark' },
          ]}
          value={pref}
          onChange={setPref}
        />

        <Stack gap="sm">
          <Text variant="display">Find a charger</Text>
          <Text variant="title1">Title one</Text>
          <Text variant="title2">Title two</Text>
          <Text variant="title3">Title three</Text>
          <Text>Body text reads at 16 with a 24 line height, comfortable for longer sentences.</Text>
          <Text variant="callout" tone="secondary">
            Secondary callout text
          </Text>
          <Text variant="footnote" tone="tertiary">
            Tertiary footnote · updated 2 min ago
          </Text>
          <Text variant="overline" tone="primary">
            Overline label
          </Text>
          <Text variant="numeric" tabular>
            Rs 1,250.00
          </Text>
        </Stack>

        <Stack gap="sm">
          <Button title="Primary action" icon="flash" />
          <Button title="Secondary" variant="secondary" />
          <Row gap="sm">
            <Button title="Outline" variant="outline" style={{ flex: 1 }} />
            <Button title="Ghost" variant="ghost" style={{ flex: 1 }} />
          </Row>
          <Row gap="sm">
            <Button title="Danger" variant="danger" style={{ flex: 1 }} />
            <Button title="Loading" loading style={{ flex: 1 }} />
            <Button title="Disabled" disabled style={{ flex: 1 }} />
          </Row>
          <Row gap="sm">
            <Button title="Small" size="sm" variant="secondary" />
            <IconButton icon="heart-outline" accessibilityLabel="Save" variant="outline" />
            <IconButton icon="navigate" accessibilityLabel="Directions" variant="filled" />
            <IconButton icon="share-outline" accessibilityLabel="Share" variant="tonal" />
          </Row>
        </Stack>

        <Stack gap="lg">
          <PhoneField label="Mobile number" value={phone} onChangeDigits={setPhone} helper="We'll text you a 6-digit code." />
          <TextField label="Full name" icon="person-outline" placeholder="e.g. Ayesha Malik" />
          <TextField label="Email" optional icon="mail-outline" placeholder="you@example.com" error="Enter a valid email address." />
          <Select
            label="City"
            value={city}
            onChange={setCity}
            options={[
              { label: 'Lahore', value: 'Lahore' },
              { label: 'Karachi', value: 'Karachi' },
              { label: 'Islamabad', value: 'Islamabad' },
            ]}
          />
          <OtpInput value={code} onChange={setCode} autoFocus={false} />
        </Stack>

        <Stack gap="md">
          <SectionHeader title="Filters" actionLabel="Clear" onAction={() => setChip('all')} />
          <Row gap="sm" wrap>
            {['all', 'fast', 'solar', 'type2'].map((c) => (
              <Chip key={c} label={c === 'all' ? 'All' : c === 'fast' ? 'Fast 50 kW+' : c === 'solar' ? 'Solar' : 'Type 2'} icon={c === 'solar' ? 'sunny-outline' : undefined} selected={chip === c} onPress={() => setChip(c)} />
            ))}
          </Row>
          <SegmentedControl options={[{ label: 'Upcoming', value: 'up' }, { label: 'Past', value: 'past' }]} value={seg} onChange={setSeg} />
          <Row gap="sm" wrap>
            <Badge label="Available" tone="success" dot />
            <Badge label="Busy" tone="warning" dot />
            <Badge label="Offline" tone="danger" dot />
            <Badge label="85% solar" tone="solar" icon="sunny" />
            <Badge label="Verified host" tone="primary" icon="shield-checkmark" />
            <Badge label="Type 2" />
          </Row>
        </Stack>

        <Card variant="elevated" onPress={() => undefined} accessibilityLabel="DHA Solar Hub">
          <Stack gap="md">
            <Row gap="md">
              <Avatar name="Hamza Khan" size={44} />
              <Stack flex={1} gap="xxs">
                <Text variant="bodyStrong">DHA Phase 5 Solar Hub</Text>
                <Rating value={4.9} count={42} />
              </Stack>
              <Badge label="Available" tone="success" dot />
            </Row>
            <Divider />
            <Row justify="space-between">
              <Text variant="subhead" tone="secondary">
                22 kW · Type 2
              </Text>
              <Text variant="bodyStrong" tabular>
                Rs 65/kWh
              </Text>
            </Row>
          </Stack>
        </Card>

        <Card padding="none">
          <ListItem title="Language" icon="language-outline" value="English" onPress={() => undefined} />
          <Divider inset={68} />
          <ListItem title="Notifications" icon="notifications-outline" trailing={<Switch value={on} onValueChange={setOn} accessibilityLabel="Notifications" />} />
          <Divider inset={68} />
          <ListItem title="Payout account" subtitle="Raast · ••••4321" icon="wallet-outline" iconTone="primary" onPress={() => undefined} />
          <Divider inset={68} />
          <ListItem title="Log out" icon="log-out-outline" destructive onPress={async () => { if (await confirm({ title: 'Log out?', message: 'You will need a new code to sign in again.', confirmLabel: 'Log out', destructive: true })) toast('Logged out'); }} />
        </Card>

        <Stack gap="md">
          <Stepper label="Price per kWh" value={rate} onChange={setRate} min={30} max={150} step={5} format={(v) => `Rs ${v}`} />
          <ProgressBar value={0.62} label="Battery 62%" />
          <ProgressBar value={0.85} tone="solar" label="Solar 85%" />
          <StepIndicator current={2} total={5} title="Location" />
        </Stack>

        <Stack gap="sm">
          <Skeleton height={20} width="60%" />
          <Skeleton height={14} />
          <Skeleton height={14} width="80%" />
        </Stack>

        <Button title="Open sheet" variant="outline" onPress={() => setSheet(true)} />
        <EmptyState icon="calendar-outline" title="No bookings yet" message="When you book a charger it will show up here." actionLabel="Find a charger" onAction={() => undefined} />
      </Stack>

      <Sheet visible={sheet} onClose={() => setSheet(false)} title="Filters" subtitle="Narrow down chargers" footer={<Button title="Show 7 chargers" fullWidth onPress={() => setSheet(false)} />}>
        <Text tone="secondary">Sheet content goes here. Drag the handle down to close.</Text>
        <Stepper label="Minimum power" value={22} onChange={() => undefined} format={(v) => `${v} kW`} />
      </Sheet>
    </Screen>
  );
}
