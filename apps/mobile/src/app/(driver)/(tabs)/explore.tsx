import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppHeader } from '@/components/AppHeader';
import { ExploreScreen } from '@/screens/ExploreScreen';
import { useChargers, useVehicles } from '@/hooks';
import { Screen } from '@/ui';

export default function DriverExploreRoute() {
  const router = useRouter();
  const { view } = useLocalSearchParams<{ view?: string }>();
  const { data: chargers = [], isLoading, isError, refetch } = useChargers();
  const { data: vehicles = [] } = useVehicles();
  const defaultVehicle = vehicles.find((v) => v.isDefault) || vehicles[0];

  return (
    <Screen header={<AppHeader unreadCount={2} />} scroll={false} padded={false} width="full">
      <ExploreScreen
        chargers={chargers}
        defaultVehicle={defaultVehicle}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        onOpenCharger={(c) => router.push(`/charger/${c.id}`)}
        initialExpanded={view === 'list'}
      />
    </Screen>
  );
}
