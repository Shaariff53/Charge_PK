export type UserRole = 'chargee' | 'host';

export type ChargerConnectorType = 'Type 2' | 'CCS 2' | 'CHAdeMO' | '3-Pin UK/PK';

export interface HostCharger {
  id: string;
  name: string;
  hostName: string;
  avatar: string;
  address: string;
  city: string;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  connectorType: ChargerConnectorType;
  powerKw: number;
  ratePerKwh: number; // in PKR or currency unit
  unattendedFee: number; // parking / idle fee per hour
  available: boolean;
  status: 'available' | 'busy' | 'scheduled';
  description: string;
  parkingInfo: string;
  isVerified: boolean;
  isSolarNetMetered?: boolean;
  solarPercentage?: number;
  powerGrid?: string;
  acceptedPayments?: string[];
  isM2MotorwayCorridor?: boolean;
  coordinates: {
    lat: number;
    lng: number;
  };
}

export interface EVVehicle {
  id: string;
  make: string;
  model: string;
  batteryKwh: number;
  connectorType: ChargerConnectorType;
  plateNumber: string;
  isDefault: boolean;
  estimatedRangeKm: number;
}

export type BookingStatus =
  | 'pending'
  | 'approved'
  | 'in-progress'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export interface Booking {
  id: string;
  chargerId: string;
  chargerName: string;
  hostName: string;
  address: string;
  vehicleId: string;
  vehicleName: string;
  date: string;
  startTime: string;
  endTime: string;
  durationHours: number;
  estimatedKwh: number;
  ratePerKwh: number;
  totalCost: number;
  status: BookingStatus;
  isRecurring: boolean;
  recurringDays?: string[];
  createdAt: string;
}

export interface ChargingSession {
  id: string;
  bookingId?: string;
  chargerName: string;
  hostName: string;
  vehicleName: string;
  startedAt: string;
  durationSeconds: number;
  energyKwh: number;
  targetKwh: number;
  currentPowerKw: number;
  batteryPercentage: number;
  currentCost: number;
  ratePerKwh: number;
  solarPercentage?: number;
  powerGrid?: string;
  voltageVolts?: number;
  amperageAmps?: number;
  status: 'charging' | 'paused' | 'completed' | 'disputed';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'booking' | 'session' | 'payment' | 'system';
}
