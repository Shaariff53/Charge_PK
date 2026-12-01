import type { StyleProp, ViewStyle } from 'react-native';
import type { HostCharger } from '@/types';
import type { Camera, Insets, LatLng, Size } from '@/features/explore/geo';

/** What screens can ask the map to do. The same on web (MapLibre) and phones (react-native-maps). */
export interface MapHandle {
  /** Show all these points in the uncovered part of the map. */
  fit: (points: LatLng[], opts?: { animated?: boolean; minKmPerPx?: number }) => void;
  /** Centre on a point in the uncovered part of the map, at `kmPerPx` (default: a few streets across). */
  centerOn: (point: LatLng, kmPerPx?: number) => void;
  /** Zoom in (factor > 1) or out (factor < 1) around the centre. */
  zoomBy: (factor: number) => void;
  /** True when the point is inside the uncovered part of the map. */
  isVisible: (point: LatLng) => boolean;
}

export interface InteractiveMapProps {
  chargers?: HostCharger[];
  selectedId?: string | null;
  /** Called with the tapped charger, or null when the empty map is tapped. */
  onSelect?: (charger: HostCharger | null) => void;
  userLocation?: LatLng | null;
  /** Parts of the map covered by floating UI (search bar, sheet). Fits and centring avoid them. */
  insets?: Partial<Insets>;
  /** Camera for the first frame, once the map knows its size. */
  initialCamera?: (size: Size, insets: Insets) => Camera;
  /** Drag to pan and pinch or scroll to zoom (default true). */
  interactive?: boolean;
  /** Preview mode: a soft circle around an approximate area instead of pins. */
  approximateArea?: { center: LatLng; radiusKm: number } | null;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const NO_INSETS: Insets = { top: 0, bottom: 0, left: 0, right: 0 };

/** Markers closer than this many pixels merge into a numbered cluster. */
export const CLUSTER_RADIUS_PX = 52;
