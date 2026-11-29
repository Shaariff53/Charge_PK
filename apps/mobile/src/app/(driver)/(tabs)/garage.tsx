import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '@/components/Header';
import { MyVehiclesScreen } from '@/screens/MyVehiclesScreen';
import {
  useVehicles,
  useAddVehicle,
  useUpdateVehicle,
  useDeleteVehicle,
  useSetDefaultVehicle,
} from '@/hooks/useVehicles';
import { useAppStore } from '@/store/appStore';
import { EVVehicle } from '@/types';
import { THEME } from '@/theme';

export default function DriverGarageRoute() {
  const router = useRouter();
  const activeRole = useAppStore((state) => state.activeRole);
  const toggleRole = useAppStore((state) => state.toggleRole);

  const { data: vehicles = [], isLoading, refetch, isRefetching } = useVehicles();
  const addVehicleMutation = useAddVehicle();
  const updateVehicleMutation = useUpdateVehicle();
  const deleteVehicleMutation = useDeleteVehicle();
  const setDefaultMutation = useSetDefaultVehicle();

  const handleRoleToggle = () => {
    toggleRole();
    router.replace('/(host)/(tabs)/dashboard');
  };

  const handleAdd = async (newVehicle: EVVehicle) => {
    await addVehicleMutation.mutateAsync({
      make: newVehicle.make,
      model: newVehicle.model,
      batteryKwh: newVehicle.batteryKwh,
      connectorType: newVehicle.connectorType,
      plateNumber: newVehicle.plateNumber,
      isDefault: newVehicle.isDefault,
      estimatedRangeKm: newVehicle.estimatedRangeKm,
    });
  };

  const handleEdit = async (vehicle: EVVehicle) => {
    await updateVehicleMutation.mutateAsync({
      id: vehicle.id,
      updates: {
        make: vehicle.make,
        model: vehicle.model,
        batteryKwh: vehicle.batteryKwh,
        connectorType: vehicle.connectorType,
        plateNumber: vehicle.plateNumber,
        estimatedRangeKm: vehicle.estimatedRangeKm,
      },
    });
  };

  const handleDelete = async (vehicleId: string) => {
    await deleteVehicleMutation.mutateAsync(vehicleId);
  };

  const handleSetDefault = async (vehicleId: string) => {
    await setDefaultMutation.mutateAsync(vehicleId);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        role={activeRole}
        onToggleRole={handleRoleToggle}
        unreadCount={0}
      />
      <MyVehiclesScreen
        vehicles={vehicles}
        onAddVehicle={handleAdd}
        onEditVehicle={handleEdit}
        onDeleteVehicle={handleDelete}
        onSetDefault={handleSetDefault}
        isLoading={isLoading}
        onRefresh={refetch}
        isRefreshing={isRefetching}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
});
