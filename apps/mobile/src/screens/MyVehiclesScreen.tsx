import React, { useState } from 'react';
import { View } from 'react-native';
import { AppHeader } from '@/components/AppHeader';
import { IconTile } from '@/features/driver/parts';
import { VehicleFormSheet, type VehicleFormValues } from '@/features/driver/VehicleFormSheet';
import { EVVehicle } from '@/types';
import {
  Badge,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  makeStyles,
  Row,
  Screen,
  Skeleton,
  Stack,
  Text,
  useConfirm,
  useToast,
  type IconName,
} from '@/ui';
import { AppHaptics } from '@/utils/haptics';

interface MyVehiclesScreenProps {
  vehicles: EVVehicle[];
  onAddVehicle: (values: VehicleFormValues) => Promise<unknown>;
  onEditVehicle: (vehicleId: string, values: VehicleFormValues) => Promise<unknown>;
  onDeleteVehicle: (vehicleId: string) => Promise<unknown>;
  onSetDefault: (vehicleId: string) => Promise<unknown>;
  isLoading?: boolean;
  isError?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export const MyVehiclesScreen: React.FC<MyVehiclesScreenProps> = ({
  vehicles,
  onAddVehicle,
  onEditVehicle,
  onDeleteVehicle,
  onSetDefault,
  isLoading = false,
  isError = false,
  onRefresh,
  isRefreshing = false,
}) => {
  const confirm = useConfirm();
  const toast = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<EVVehicle | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Default vehicle first, then the rest in the order they were added.
  const sorted = [...vehicles].sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.createdAt.localeCompare(b.createdAt));

  const openAdd = () => {
    setEditing(null);
    setSheetOpen(true);
  };
  const openEdit = (v: EVVehicle) => {
    setEditing(v);
    setSheetOpen(true);
  };

  const handleSubmit = async (values: VehicleFormValues) => {
    setSaving(true);
    try {
      if (editing) {
        await onEditVehicle(editing.id, values);
        toast({ message: 'Vehicle updated.', tone: 'success' });
      } else {
        await onAddVehicle(values);
        toast({ message: `${values.make} ${values.model} added to your garage.`, tone: 'success' });
      }
      AppHaptics.success();
      setSheetOpen(false);
    } catch {
      toast({ message: 'Could not save the vehicle. Try again.', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (v: EVVehicle) => {
    const ok = await confirm({
      title: `Remove ${v.make} ${v.model}?`,
      message: v.isDefault
        ? `${v.plateNumber} is your default vehicle. Another vehicle in your garage becomes the default.`
        : `${v.plateNumber} will be removed from your garage. Past bookings are not affected.`,
      confirmLabel: 'Remove',
      cancelLabel: 'Keep',
      destructive: true,
      icon: 'trash-outline',
    });
    if (!ok) return;
    setBusyId(v.id);
    try {
      await onDeleteVehicle(v.id);
      toast({ message: `${v.make} ${v.model} removed.`, tone: 'success' });
    } catch {
      toast({ message: 'Could not remove the vehicle. Try again.', tone: 'danger' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDefault = async (v: EVVehicle) => {
    setBusyId(v.id);
    try {
      await onSetDefault(v.id);
      AppHaptics.selection();
      toast({ message: `${v.make} ${v.model} is now your default vehicle.`, tone: 'success' });
    } catch {
      toast({ message: 'Could not change the default vehicle. Try again.', tone: 'danger' });
    } finally {
      setBusyId(null);
    }
  };

  let content: React.ReactNode;
  if (isLoading && vehicles.length === 0) {
    content = (
      <Stack gap="md">
        <VehicleSkeleton />
        <VehicleSkeleton />
      </Stack>
    );
  } else if (isError && vehicles.length === 0) {
    content = <ErrorState message="We could not load your vehicles. Check your connection and try again." onAction={onRefresh} />;
  } else if (vehicles.length === 0) {
    content = (
      <EmptyState
        icon="car-sport-outline"
        title="Add your first EV"
        message="Tell us what you drive and we will only show chargers with the right connector."
        actionLabel="Add vehicle"
        onAction={openAdd}
      />
    );
  } else {
    content = (
      <Stack gap="md">
        <Row justify="space-between" gap="md">
          <Text variant="subhead" tone="secondary">
            {vehicles.length === 1 ? '1 vehicle' : `${vehicles.length} vehicles`}
          </Text>
          <Button title="Add vehicle" icon="add" size="sm" variant="secondary" onPress={openAdd} />
        </Row>
        {sorted.map((v) => (
          <VehicleCard
            key={v.id}
            vehicle={v}
            busy={busyId === v.id}
            canDelete={vehicles.length > 1}
            onEdit={() => openEdit(v)}
            onDelete={() => handleDelete(v)}
            onSetDefault={() => handleDefault(v)}
          />
        ))}
        <Text variant="footnote" tone="tertiary" align="center">
          Your default vehicle is pre-selected when you book a charger.
        </Text>
      </Stack>
    );
  }

  return (
    <Screen header={<AppHeader title="Garage" />} refreshing={isRefreshing} onRefresh={onRefresh}>
      {content}
      <VehicleFormSheet
        visible={sheetOpen}
        vehicle={editing}
        isFirst={vehicles.length === 0}
        saving={saving}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleSubmit}
      />
    </Screen>
  );
};

function VehicleCard({
  vehicle: v,
  busy,
  canDelete,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  vehicle: EVVehicle;
  busy: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}) {
  const styles = useStyles();
  return (
    <Card variant="elevated">
      <Stack gap="lg">
        <Row gap="md" align="flex-start">
          <IconTile icon="car-sport-outline" tone={v.isDefault ? 'primary' : 'neutral'} />
          <Stack flex={1} gap="xs">
            <Text variant="title3" numberOfLines={2}>
              {v.make} {v.model}
            </Text>
            <View style={styles.plate} accessibilityLabel={`Registration ${v.plateNumber}`}>
              <Text variant="label" tabular style={styles.plateText}>
                {v.plateNumber}
              </Text>
            </View>
          </Stack>
          {v.isDefault ? <Badge label="Default" icon="checkmark-circle" tone="primary" /> : null}
        </Row>

        <Row gap="sm" align="stretch">
          <Spec icon="battery-full-outline" label="Battery" value={`${v.batteryKwh} kWh`} />
          <Spec icon="flash-outline" label="Port" value={v.connectorType === '3-Pin UK/PK' ? '3-pin' : v.connectorType} />
          <Spec icon="speedometer-outline" label="Range" value={`~${v.estimatedRangeKm} km`} />
        </Row>

        <Divider />

        <Row gap="sm">
          {v.isDefault ? (
            <Text variant="footnote" tone="secondary" style={styles.flex}>
              Used for new bookings
            </Text>
          ) : (
            <View style={styles.flex}>
              <Button title="Make default" variant="ghost" size="sm" onPress={onSetDefault} loading={busy} style={styles.ghostStart} />
            </View>
          )}
          <IconButton icon="create-outline" accessibilityLabel={`Edit ${v.make} ${v.model}`} variant="tonal" size={40} onPress={onEdit} />
          {canDelete ? (
            <IconButton
              icon="trash-outline"
              tone="danger"
              accessibilityLabel={`Remove ${v.make} ${v.model}`}
              variant="tonal"
              size={40}
              onPress={onDelete}
              disabled={busy}
            />
          ) : null}
        </Row>
      </Stack>
    </Card>
  );
}

function Spec({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.spec} accessible accessibilityLabel={`${label} ${value}`}>
      <Icon name={icon} size="sm" tone="secondary" />
      <Text variant="subhead" weight="semibold" tabular numberOfLines={1}>
        {value}
      </Text>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

function VehicleSkeleton() {
  return (
    <Card variant="elevated">
      <Stack gap="lg">
        <Row gap="md">
          <Skeleton width={44} height={44} radius={12} />
          <Stack flex={1} gap="sm">
            <Skeleton width="60%" height={18} />
            <Skeleton width={110} height={24} radius={6} />
          </Stack>
        </Row>
        <Row gap="sm">
          <Skeleton height={72} radius={12} style={{ flex: 1 }} />
          <Skeleton height={72} radius={12} style={{ flex: 1 }} />
          <Skeleton height={72} radius={12} style={{ flex: 1 }} />
        </Row>
      </Stack>
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1 },
  plate: {
    alignSelf: 'flex-start',
    paddingHorizontal: t.space.sm,
    paddingVertical: t.space.xxs,
    borderRadius: t.radius.xs,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surfaceMuted,
  },
  plateText: { letterSpacing: 1 },
  spec: {
    flex: 1,
    gap: t.space.xxs,
    padding: t.space.md,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surfaceMuted,
  },
  ghostStart: { alignSelf: 'flex-start', paddingHorizontal: t.space.sm },
}));
