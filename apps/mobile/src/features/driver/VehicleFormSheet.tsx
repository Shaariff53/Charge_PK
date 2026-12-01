import React, { useState } from 'react';
import { PAKISTAN_VEHICLE_CATALOG } from '@/data/vehicleCatalog';
import { ChargerConnectorType, EVVehicle } from '@/types';
import { Button, ListItem, Select, Sheet, Switch, Text, TextField, type SelectOption } from '@/ui';

export interface VehicleFormValues {
  make: string;
  model: string;
  batteryKwh: number;
  connectorType: ChargerConnectorType;
  plateNumber: string;
  isDefault: boolean;
}

const CONNECTORS: SelectOption<ChargerConnectorType>[] = [
  { value: 'CCS 2', label: 'CCS 2', description: 'Most new EVs in Pakistan (BYD, MG, Deepal)' },
  { value: 'Type 2', label: 'Type 2', description: 'AC charging port' },
  { value: 'GB/T', label: 'GB/T', description: 'Chinese standard' },
  { value: 'CHAdeMO', label: 'CHAdeMO', description: 'Older Nissan and Japanese imports' },
  { value: '3-Pin UK/PK', label: '3-pin wall plug', description: 'Small EVs with a portable charger' },
];

const CATALOG: SelectOption<string>[] = PAKISTAN_VEHICLE_CATALOG.map((v) => ({
  value: v.id,
  label: `${v.make} ${v.model}`,
  description: `${v.batteryKwh} kWh · ${v.connectorType}`,
}));

type Errors = Partial<Record<'make' | 'model' | 'battery' | 'plate', string>>;

/** Add or edit a vehicle. Popular Pakistani models can fill the form in one tap. */
export function VehicleFormSheet({
  visible,
  vehicle,
  isFirst,
  saving,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  /** The vehicle being edited, or null to add a new one. */
  vehicle: EVVehicle | null;
  /** The garage is empty, so this vehicle becomes the default. */
  isFirst: boolean;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (values: VehicleFormValues) => void;
}) {
  const [preset, setPreset] = useState<string | null>(null);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [battery, setBattery] = useState('');
  const [plate, setPlate] = useState('');
  const [connector, setConnector] = useState<ChargerConnectorType>('CCS 2');
  const [isDefault, setIsDefault] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  // Fill the form each time the sheet opens, from the vehicle being edited (or blank to add one).
  const [openedWith, setOpenedWith] = useState({ visible: false, vehicle, isFirst });
  if (openedWith.visible !== visible || openedWith.vehicle !== vehicle || openedWith.isFirst !== isFirst) {
    setOpenedWith({ visible, vehicle, isFirst });
    if (visible) {
      setPreset(null);
      setMake(vehicle?.make ?? '');
      setModel(vehicle?.model ?? '');
      setBattery(vehicle ? String(vehicle.batteryKwh) : '');
      setPlate(vehicle?.plateNumber ?? '');
      setConnector(vehicle?.connectorType ?? 'CCS 2');
      setIsDefault(vehicle?.isDefault ?? isFirst);
      setErrors({});
    }
  }

  const applyPreset = (id: string) => {
    const p = PAKISTAN_VEHICLE_CATALOG.find((v) => v.id === id);
    setPreset(id);
    if (!p) return;
    setMake(p.make);
    setModel(p.model);
    setBattery(String(p.batteryKwh));
    setConnector(p.connectorType);
    setErrors((e) => ({ ...e, make: undefined, model: undefined, battery: undefined }));
  };

  const submit = () => {
    const kwh = parseFloat(battery.replace(',', '.'));
    const cleanPlate = plate.trim().toUpperCase();
    const next: Errors = {};
    if (!make.trim()) next.make = 'Enter the make, e.g. BYD.';
    if (!model.trim()) next.model = 'Enter the model, e.g. Atto 3.';
    if (!Number.isFinite(kwh) || kwh < 5 || kwh > 200) next.battery = 'Enter the battery size in kWh, between 5 and 200.';
    if (cleanPlate.replace(/[^A-Z0-9]/g, '').length < 3) next.plate = 'Enter the registration number, e.g. LEA-24-9102.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSubmit({
      make: make.trim(),
      model: model.trim(),
      batteryKwh: Math.round(kwh * 10) / 10,
      connectorType: connector,
      plateNumber: cleanPlate,
      isDefault: isFirst || isDefault,
    });
  };

  const editing = !!vehicle;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={editing ? 'Edit vehicle' : 'Add a vehicle'}
      subtitle={editing ? `${vehicle.make} ${vehicle.model}` : 'We use it to show chargers that fit your car.'}
      footer={<Button title={editing ? 'Save changes' : 'Add vehicle'} onPress={submit} loading={saving} fullWidth />}
    >
      {!editing ? (
        <Select
          label="Popular models"
          placeholder="Choose to fill in the details"
          sheetTitle="Popular EVs in Pakistan"
          value={preset}
          options={CATALOG}
          onChange={applyPreset}
          helper="Optional. You can also type the details below."
        />
      ) : null}
      <TextField
        label="Make"
        placeholder="e.g. BYD"
        value={make}
        onChangeText={(v) => {
          setMake(v);
          if (errors.make) setErrors((e) => ({ ...e, make: undefined }));
        }}
        error={errors.make}
        autoCapitalize="words"
      />
      <TextField
        label="Model"
        placeholder="e.g. Atto 3"
        value={model}
        onChangeText={(v) => {
          setModel(v);
          if (errors.model) setErrors((e) => ({ ...e, model: undefined }));
        }}
        error={errors.model}
      />
      <TextField
        label="Battery size"
        placeholder="e.g. 60.5"
        value={battery}
        onChangeText={(v) => {
          setBattery(v);
          if (errors.battery) setErrors((e) => ({ ...e, battery: undefined }));
        }}
        keyboardType="decimal-pad"
        trailing={
          <Text variant="body" tone="secondary">
            kWh
          </Text>
        }
        error={errors.battery}
      />
      <Select label="Charging port" value={connector} options={CONNECTORS} onChange={setConnector} />
      <TextField
        label="Registration number"
        placeholder="e.g. LEA-24-9102"
        value={plate}
        onChangeText={(v) => {
          setPlate(v.toUpperCase());
          if (errors.plate) setErrors((e) => ({ ...e, plate: undefined }));
        }}
        autoCapitalize="characters"
        autoCorrect={false}
        error={errors.plate}
        helper="Hosts use it to recognise your car at the gate."
      />
      {!isFirst && !vehicle?.isDefault ? (
        <ListItem
          title="Use as my default vehicle"
          subtitle="Pre-selected when you book"
          trailing={<Switch value={isDefault} onValueChange={setIsDefault} accessibilityLabel="Use as my default vehicle" />}
        />
      ) : null}
    </Sheet>
  );
}
