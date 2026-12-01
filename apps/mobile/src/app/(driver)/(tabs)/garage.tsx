import React from 'react';
import { MyVehiclesScreen } from '@/screens/MyVehiclesScreen';
import { useVehicles, useAddVehicle, useUpdateVehicle, useDeleteVehicle, useSetDefaultVehicle } from '@/hooks/useVehicles';

/** Rough real-world range for Pakistani driving conditions, about 6.5 km per kWh. */
const rangeFor = (batteryKwh: number) => Math.round(batteryKwh * 6.5);

export default function DriverGarageRoute() {
  const { data: vehicles = [], isLoading, isError, refetch, isRefetching } = useVehicles();
  const addVehicle = useAddVehicle();
  const updateVehicle = useUpdateVehicle();
  const deleteVehicle = useDeleteVehicle();
  const setDefault = useSetDefaultVehicle();

  return (
    <MyVehiclesScreen
      vehicles={vehicles}
      onAddVehicle={(v) =>
        addVehicle.mutateAsync({
          make: v.make,
          model: v.model,
          batteryKwh: v.batteryKwh,
          connectorType: v.connectorType,
          plateNumber: v.plateNumber,
          isDefault: v.isDefault,
          estimatedRangeKm: rangeFor(v.batteryKwh),
        })
      }
      onEditVehicle={async (id, v) => {
        await updateVehicle.mutateAsync({
          id,
          updates: {
            make: v.make,
            model: v.model,
            batteryKwh: v.batteryKwh,
            connectorType: v.connectorType,
            plateNumber: v.plateNumber,
            estimatedRangeKm: rangeFor(v.batteryKwh),
            updatedAt: new Date().toISOString(),
          },
        });
        if (v.isDefault) await setDefault.mutateAsync(id);
      }}
      onDeleteVehicle={(id) => deleteVehicle.mutateAsync(id)}
      onSetDefault={(id) => setDefault.mutateAsync(id)}
      isLoading={isLoading}
      isError={isError}
      onRefresh={() => {
        refetch();
      }}
      isRefreshing={isRefetching}
    />
  );
}
