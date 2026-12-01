import React, { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import MapView, { Circle, Marker, type MapPressEvent, type MapStyleElement, type Region } from 'react-native-maps';
import { KM_PER_DEG, centerCamera, clampKpp, clusterPoints, fitCamera, project, type Camera, type Insets, type LatLng, type Size } from '@/features/explore/geo';
import type { HostCharger } from '@/types';
import { useTheme } from '@/ui';
import { ChargerPinBody, ClusterBody, PIN_DOT_OFFSET, UserDot, chargerPinLabel } from './map/Markers';
import { CLUSTER_RADIUS_PX, NO_INSETS, type InteractiveMapProps, type MapHandle } from './map/types';

export type { InteractiveMapProps, MapHandle } from './map/types';

/**
 * Phone map: react-native-maps (Apple Maps on iOS, Google Maps on Android; both work in Expo Go).
 * Release Android builds need a Google Maps key: see app.config.js. The web build uses
 * InteractiveMap.web.tsx (MapLibre) instead; both take the same props and handle.
 */

const IOS = Platform.OS === 'ios';
const rad = (d: number) => (d * Math.PI) / 180;

function regionFor(cam: Camera, size: Size): Region {
  const kmPerPx = clampKpp(cam.kmPerPx);
  return {
    latitude: cam.lat,
    longitude: cam.lng,
    latitudeDelta: (size.height * kmPerPx) / KM_PER_DEG,
    longitudeDelta: (size.width * kmPerPx) / (KM_PER_DEG * Math.cos(rad(cam.lat))),
  };
}

function cameraFor(region: Region, size: Size): Camera {
  // Longitude is linear on screen, so it gives the scale exactly.
  return { lat: region.latitude, lng: region.longitude, kmPerPx: (region.longitudeDelta * KM_PER_DEG * Math.cos(rad(region.latitude))) / Math.max(1, size.width) };
}

const centroid = (items: HostCharger[]): LatLng => ({
  lat: items.reduce((a, c) => a + c.coordinates.lat, 0) / items.length,
  lng: items.reduce((a, c) => a + c.coordinates.lng, 0) / items.length,
});

const toCoord = (p: LatLng) => ({ latitude: p.lat, longitude: p.lng });

/** `#RRGGBB` plus an opacity, as `#RRGGBBAA`. */
const withAlpha = (hex: string, alpha: number) => (/^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${Math.round(alpha * 255).toString(16).padStart(2, '0')}` : hex);

/** Pin heights (see ChargerPinBody): top padding + pill + gap + dot. */
const pinHeight = (selected: boolean) => 4 + (selected ? 36 : 32) + 3 + 10;

/** Google Maps (Android) styles: hide shop and transit icons so charger pins stand out. */
const QUIET: MapStyleElement[] = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
];
const NIGHT: MapStyleElement[] = [
  ...QUIET,
  { elementType: 'geometry', stylers: [{ color: '#1d2733' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8b9bb0' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#121a24' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#223040' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1c3a33' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2c3a4a' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1a2430' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3d4f63' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f2235' }] },
];

export const InteractiveMap = forwardRef<MapHandle, InteractiveMapProps>(function InteractiveMap(
  { chargers = [], selectedId, onSelect, userLocation, insets: insetsProp, initialCamera, interactive = true, approximateArea, style, accessibilityLabel },
  ref
) {
  const t = useTheme();
  const mapRef = useRef<MapView>(null);
  const [size, setSize] = useState<Size | null>(null);
  // The region the markers were last laid out for (updated when a pan or zoom ends).
  const [region, setRegion] = useState<Region | null>(null);
  const regionRef = useRef<Region | null>(null);
  const sizeRef = useRef<Size | null>(null);
  const insets: Insets = { ...NO_INSETS, ...insetsProp };
  const insetsRef = useRef(insets);
  useLayoutEffect(() => {
    insetsRef.current = insets;
  });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width <= 0 || height <= 0) return;
    const s = { width, height };
    sizeRef.current = s;
    setSize(s);
    if (!regionRef.current) {
      const cam = initialCamera ? initialCamera(s, insetsRef.current) : fitCamera(chargers.map((c) => c.coordinates), s, insetsRef.current);
      regionRef.current = regionFor(cam, s);
      setRegion(regionRef.current);
    }
  };

  const go = (cam: Camera, animated = true) => {
    const s = sizeRef.current;
    if (s) mapRef.current?.animateToRegion(regionFor(cam, s), animated ? 450 : 0);
  };

  useImperativeHandle(ref, () => ({
    fit: (points, opts) => {
      const s = sizeRef.current;
      if (s) go(fitCamera(points, s, insetsRef.current, { minKmPerPx: opts?.minKmPerPx }), opts?.animated ?? true);
    },
    centerOn: (point, kmPerPx) => {
      const s = sizeRef.current;
      const r = regionRef.current;
      const current = s && r ? cameraFor(r, s).kmPerPx : 0.02;
      go(centerCamera(point, kmPerPx ?? Math.min(current, 0.02), insetsRef.current));
    },
    zoomBy: (factor) => {
      const s = sizeRef.current;
      const r = regionRef.current;
      if (!s || !r) return;
      const cam = cameraFor(r, s);
      go({ ...cam, kmPerPx: cam.kmPerPx / factor });
    },
    isVisible: (point) => {
      const s = sizeRef.current;
      const r = regionRef.current;
      if (!s || !r) return false;
      const p = project(point, cameraFor(r, s), s);
      const i = insetsRef.current;
      return p.x >= i.left && p.x <= s.width - i.right && p.y >= i.top && p.y <= s.height - i.bottom;
    },
  }));

  const zoomToCluster = (items: HostCharger[]) => {
    const s = sizeRef.current;
    const r = regionRef.current;
    if (!s || !r) return;
    const current = cameraFor(r, s);
    const next = fitCamera(items.map((i) => i.coordinates), s, insetsRef.current, { minKmPerPx: 0.0015 });
    // Points that cannot be separated further: just zoom in.
    go(next.kmPerPx < current.kmPerPx * 0.85 ? next : { ...centroid(items), kmPerPx: current.kmPerPx / 2.8 });
  };

  // Clustering in screen space for the last settled camera.
  const cam = size && region ? cameraFor(region, size) : null;
  const clusters = cam && size ? clusterPoints(chargers.map((c) => ({ item: c, ...project(c.coordinates, cam, size) })), CLUSTER_RADIUS_PX, selectedId) : [];

  // Android draws custom markers as snapshots: let them redraw briefly whenever their look changes.
  const look = `${t.isDark}|${selectedId}|${clusters.map((c) => c.key).join(',')}`;
  const [settledLook, setSettledLook] = useState<string | null>(null);
  const tracking = settledLook !== look;
  useEffect(() => {
    const id = setTimeout(() => setSettledLook(look), 700);
    return () => clearTimeout(id);
  }, [look]);

  const onPress = (e: MapPressEvent) => {
    // iOS also reports taps on markers here.
    if (e.nativeEvent.action === 'marker-press') return;
    onSelect?.(null);
  };

  return (
    <View
      style={[styles.root, { backgroundColor: t.isDark ? t.colors.background : t.colors.surfaceMuted }, style]}
      onLayout={onLayout}
      pointerEvents={interactive ? 'auto' : 'none'}
      accessibilityLabel={accessibilityLabel ?? 'Map of chargers'}
    >
      {size && region ? (
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={region}
          onRegionChangeComplete={(r) => {
            regionRef.current = r;
            setRegion(r);
          }}
          onPress={onPress}
          userInterfaceStyle={t.isDark ? 'dark' : 'light'}
          customMapStyle={t.isDark ? NIGHT : QUIET}
          legalLabelInsets={{ top: 0, left: 0, right: 0, bottom: insets.bottom }}
          appleLogoInsets={{ top: 0, left: 0, right: 0, bottom: insets.bottom }}
          scrollEnabled={interactive}
          zoomEnabled={interactive}
          rotateEnabled={false}
          pitchEnabled={false}
          showsCompass={false}
          toolbarEnabled={false}
          moveOnMarkerPress={false}
          liteMode={!interactive}
        >
          {approximateArea ? (
            <Circle
              center={toCoord(approximateArea.center)}
              radius={approximateArea.radiusKm * 1000}
              fillColor={withAlpha(t.colors.primary, 0.16)}
              strokeColor={t.colors.primary}
              strokeWidth={2}
            />
          ) : null}
          {userLocation ? (
            <Marker coordinate={toCoord(userLocation)} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={tracking} zIndex={1} accessibilityLabel="Your location">
              <UserDot pulse={false} />
            </Marker>
          ) : null}
          {clusters.map((c) => {
            if (c.items.length > 1) {
              return (
                <Marker
                  key={`cluster:${c.key}`}
                  coordinate={toCoord(centroid(c.items))}
                  anchor={{ x: 0.5, y: 0.5 }}
                  tracksViewChanges={tracking}
                  zIndex={2}
                  onPress={() => zoomToCluster(c.items)}
                  accessibilityLabel={`${c.items.length} chargers here. Zoom in`}
                >
                  <ClusterBody count={c.items.length} />
                </Marker>
              );
            }
            const charger = c.items[0]!;
            const selected = charger.id === selectedId;
            const h = pinHeight(selected);
            return (
              <Marker
                key={charger.id}
                coordinate={toCoord(charger.coordinates)}
                // The pin's dot sits on the charger: Google Maps uses `anchor`, Apple Maps `centerOffset`.
                anchor={{ x: 0.5, y: (h - PIN_DOT_OFFSET) / h }}
                centerOffset={IOS ? { x: 0, y: -(h / 2 - PIN_DOT_OFFSET) } : undefined}
                tracksViewChanges={tracking}
                zIndex={selected ? 4 : 3}
                onPress={() => onSelect?.(charger)}
                accessibilityLabel={chargerPinLabel(charger, selected)}
              >
                <ChargerPinBody charger={charger} selected={selected} />
              </Marker>
            );
          })}
        </MapView>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
});
