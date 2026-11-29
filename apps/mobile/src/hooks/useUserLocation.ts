import { useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { Alert } from 'react-native';

export interface UserLocationState {
  coords: { latitude: number; longitude: number } | null;
  city: string | null;
  permissionGranted: boolean;
  loading: boolean;
  requestPermission: () => Promise<boolean>;
}

export function useUserLocation(): UserLocationState {
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [loading, setLoading] = useState(false);

  const requestPermission = async (): Promise<boolean> => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionGranted(false);
        setLoading(false);
        return false;
      }
      setPermissionGranted(true);
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      // Rough reverse geocode for Pakistan
      const lat = loc.coords.latitude;
      const lng = loc.coords.longitude;

      if (lat >= 31.3 && lat <= 31.7 && lng >= 74.1 && lng <= 74.5) {
        setCity('Lahore');
      } else if (lat >= 33.5 && lat <= 33.8 && lng >= 72.9 && lng <= 73.2) {
        setCity('Islamabad');
      } else if (lat >= 24.7 && lat <= 25.0 && lng >= 66.9 && lng <= 67.2) {
        setCity('Karachi');
      } else {
        setCity('Lahore');
      }
      return true;
    } catch {
      // Graceful fallback to default launch market
      setCity('Lahore');
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    coords,
    city,
    permissionGranted,
    loading,
    requestPermission,
  };
}
