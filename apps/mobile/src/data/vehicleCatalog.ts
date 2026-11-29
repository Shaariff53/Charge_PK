import { CatalogVehicle, ChargerConnectorType } from '@/types';

export const PAKISTAN_VEHICLE_CATALOG: CatalogVehicle[] = [
  {
    id: 'byd-atto-3',
    make: 'BYD',
    model: 'Atto 3',
    connectorType: 'CCS 2',
    batteryKwh: 60.5,
  },
  {
    id: 'deepal-s07',
    make: 'Deepal (Changan)',
    model: 'S07 SUV',
    connectorType: 'CCS 2',
    batteryKwh: 66.8,
  },
  {
    id: 'mg4-ev',
    make: 'MG',
    model: 'MG4 EV Trophy',
    connectorType: 'CCS 2',
    batteryKwh: 64.0,
  },
  {
    id: 'mg-zs-ev',
    make: 'MG',
    model: 'ZS EV',
    connectorType: 'CCS 2',
    batteryKwh: 51.1,
  },
  {
    id: 'honri-ve',
    make: 'Honri',
    model: 'VE 2.0',
    connectorType: 'Type 2',
    batteryKwh: 18.5,
  },
  {
    id: 'gigi-ev',
    make: 'GiGi',
    model: 'EV Mini',
    connectorType: 'Type 2',
    batteryKwh: 16.8,
  },
  {
    id: 'audi-etron',
    make: 'Audi',
    model: 'e-tron 55 quattro',
    connectorType: 'CCS 2',
    batteryKwh: 95.0,
  },
  {
    id: 'porsche-taycan',
    make: 'Porsche',
    model: 'Taycan 4S',
    connectorType: 'CCS 2',
    batteryKwh: 93.4,
  },
  {
    id: 'changan-lumin',
    make: 'Changan',
    model: 'Lumin Corn',
    connectorType: 'GB/T',
    batteryKwh: 28.0,
  },
  {
    id: 'bmw-ix3',
    make: 'BMW',
    model: 'iX3 M Sport',
    connectorType: 'CCS 2',
    batteryKwh: 80.0,
  },
];

export function checkVehicleCompatibility(
  vehicle: CatalogVehicle,
  chargerConnectors: ChargerConnectorType[]
): { isCompatible: boolean; warning?: string } {
  // If charger provides the vehicle's connector type, it's compatible
  // Note: CCS 2 chargers can accept Type 2 cables for AC charging
  const directlyMatches = chargerConnectors.includes(vehicle.connectorType);
  const ccsAcceptsType2 =
    vehicle.connectorType === 'Type 2' && chargerConnectors.includes('CCS 2');
  const type2AcceptsCCSVehicleAC =
    vehicle.connectorType === 'CCS 2' && chargerConnectors.includes('Type 2');

  if (directlyMatches || ccsAcceptsType2 || type2AcceptsCCSVehicleAC) {
    return { isCompatible: true };
  }

  return {
    isCompatible: false,
    warning: `Connector Mismatch: ${vehicle.make} ${vehicle.model} requires ${vehicle.connectorType}, but this charger provides: ${chargerConnectors.join(', ')}.`,
  };
}
