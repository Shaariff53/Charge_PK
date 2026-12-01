import 'maplibre-gl/dist/maplibre-gl.css';
import { AttributionControl, Map as MapLibreMap, Marker, getVersion, setWorkerUrl, type ExpressionSpecification, type MapMouseEvent } from 'maplibre-gl';
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { StyleSheet, View } from 'react-native';
import { ENV } from '@/config/env';
import { centerCamera, clampKpp, clusterPoints, fitCamera, type Camera, type Insets, type LatLng, type Size } from '@/features/explore/geo';
import type { HostCharger } from '@/types';
import { useLatestCallback, useReducedMotion, useTheme } from '@/ui';
import { ChargerPinBody, ClusterBody, PIN_DOT_OFFSET, UserDot } from './map/Markers';
import { CLUSTER_RADIUS_PX, NO_INSETS, type InteractiveMapProps, type MapHandle } from './map/types';

export type { InteractiveMapProps, MapHandle } from './map/types';

/**
 * Web map: MapLibre GL with OpenStreetMap tiles (OpenFreeMap by default, no key needed).
 * Pins, clusters and the location dot are the app's own React views, placed with MapLibre
 * markers so they move with the map in the same frame. Phones use InteractiveMap.tsx.
 */

// MapLibre draws tiles in a Web Worker. We serve our own copy (scripts/copy-map-worker.js): no CDN.
setWorkerUrl(`/maplibre/maplibre-gl-worker.js?v=${getVersion()}`);

const EARTH_KM = 40075.016686;
const rad = (d: number) => (d * Math.PI) / 180;
/** MapLibre zoom (512 px tiles) for a scale in km per pixel at a latitude, and back. */
const zoomFor = (kmPerPx: number, lat: number) => Math.log2((EARTH_KM * Math.cos(rad(lat))) / (512 * kmPerPx));
const kmPerPxAt = (zoom: number, lat: number) => (EARTH_KM * Math.cos(rad(lat))) / (512 * 2 ** zoom);

const MIN_ZOOM = 3.5;
const MAX_ZOOM = 18;
/** The camera stays around Pakistan: [west, south], [east, north]. */
const BOUNDS: [[number, number], [number, number]] = [
  [55, 18],
  [84, 40],
];

/**
 * Small changes to the stock styles once they load:
 * - place names in one script (Latin); the stock styles print both side by side, and Urdu would
 *   also need MapLibre's right-to-left text plugin to join its letters;
 * - in dark mode, land in the app's navy and blue-tinted water, instead of plain black.
 */
const LATIN_NAME: ExpressionSpecification = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
const DARK_TINT: [layer: string, property: 'background-color' | 'fill-color' | 'line-color', color: string][] = [
  ['background', 'background-color', '#0A1016'],
  ['water', 'fill-color', '#0F2233'],
  ['waterway', 'line-color', '#0F2233'],
];
function adjustStyle(map: MapLibreMap, dark: boolean) {
  for (const layer of map.getStyle().layers) {
    if (layer.type !== 'symbol') continue;
    const field = map.getLayoutProperty(layer.id, 'text-field');
    if (field && JSON.stringify(field).includes('"name')) map.setLayoutProperty(layer.id, 'text-field', LATIN_NAME);
  }
  if (dark) {
    for (const [layer, property, color] of DARK_TINT) if (map.getLayer(layer)) map.setPaintProperty(layer, property, color);
  }
}

type Slot =
  | { kind: 'pin'; key: string; at: LatLng; charger: HostCharger; selected: boolean }
  | { kind: 'cluster'; key: string; at: LatLng; items: HostCharger[] }
  | { kind: 'user'; key: string; at: LatLng }
  | { kind: 'area'; key: string; at: LatLng; radiusPx: number };

const Z: Record<Slot['kind'], number> = { area: 0, user: 1, cluster: 2, pin: 3 };

/**
 * The map markers that hold our React views. `element()` hands out one stable element per
 * key (render portals into it); `sync()` then places, updates and removes the markers.
 */
class MarkerLayer {
  private items = new Map<string, { el: HTMLDivElement; marker: Marker | null }>();

  element(key: string): HTMLDivElement {
    let item = this.items.get(key);
    if (!item) {
      item = { el: document.createElement('div'), marker: null };
      this.items.set(key, item);
    }
    return item.el;
  }

  sync(map: MapLibreMap, slots: Slot[]) {
    const keep = new Set(slots.map((s) => s.key));
    for (const [key, item] of this.items) {
      if (!keep.has(key)) {
        item.marker?.remove();
        this.items.delete(key);
      }
    }
    for (const s of slots) {
      const item = this.items.get(s.key);
      if (!item) continue;
      const lngLat: [number, number] = [s.at.lng, s.at.lat];
      if (!item.marker) {
        const pin = s.kind === 'pin';
        item.marker = new Marker({ element: item.el, anchor: pin ? 'bottom' : 'center', offset: pin ? [0, PIN_DOT_OFFSET] : [0, 0] }).setLngLat(lngLat).addTo(map);
      } else {
        item.marker.setLngLat(lngLat);
      }
      item.el.style.zIndex = String(Z[s.kind] + (s.kind === 'pin' && s.selected ? 1 : 0));
      if (s.kind === 'area' || s.kind === 'user') item.el.style.pointerEvents = 'none';
    }
  }

  clear() {
    for (const item of this.items.values()) item.marker?.remove();
    this.items.clear();
  }
}

const centroid = (items: HostCharger[]): LatLng => ({
  lat: items.reduce((a, c) => a + c.coordinates.lat, 0) / items.length,
  lng: items.reduce((a, c) => a + c.coordinates.lng, 0) / items.length,
});

const sizeOf = (map: MapLibreMap): Size => {
  const c = map.getContainer();
  return { width: c.clientWidth, height: c.clientHeight };
};

export const InteractiveMap = forwardRef<MapHandle, InteractiveMapProps>(function InteractiveMap(
  { chargers = [], selectedId, onSelect, userLocation, insets: insetsProp, initialCamera, interactive = true, approximateArea, style, accessibilityLabel },
  ref
) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const styleUrl = t.isDark ? ENV.MAP_STYLE_URL_DARK : ENV.MAP_STYLE_URL;
  const [map, setMap] = useState<MapLibreMap | null>(null);
  // The zoom the markers were last laid out for; clusters only change when it does.
  const [zoom, setZoom] = useState(0);
  const [layer] = useState(() => new MarkerLayer());
  const instance = useRef<MapLibreMap | null>(null);
  const appliedStyle = useRef(styleUrl);
  // Set while the user drags the map, so letting go over a pin does not select it.
  const lastDragEnd = useRef(0);
  const insets: Insets = { ...NO_INSETS, ...insetsProp };
  const insetsRef = useRef(insets);
  useLayoutEffect(() => {
    insetsRef.current = insets;
  });

  const onStyleLoad = useLatestCallback((m: MapLibreMap) => adjustStyle(m, t.isDark));

  const create = useLatestCallback((el: HTMLElement) => {
    const size = { width: el.clientWidth, height: el.clientHeight };
    const cam: Camera =
      initialCamera && size.width > 0 && size.height > 0 ? initialCamera(size, insetsRef.current) : fitCamera(chargers.map((c) => c.coordinates), size, insetsRef.current);
    const m = new MapLibreMap({
      container: el,
      style: styleUrl,
      center: [cam.lng, cam.lat],
      zoom: zoomFor(clampKpp(cam.kmPerPx), cam.lat),
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      maxBounds: BOUNDS,
      interactive,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      renderWorldCopies: false,
      fadeDuration: reduced ? 0 : 300,
    });
    if (interactive) {
      m.touchZoomRotate.disableRotation();
      m.keyboard.disableRotation();
    }
    // OpenStreetMap and OpenFreeMap credit: required. It shows in full at first and folds into an
    // (i) button once the map is dragged; a still preview map folds it after 5 seconds instead.
    m.addControl(new AttributionControl({ compact: true }), 'bottom-left');
    if (!interactive) {
      setTimeout(() => el.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'), 5000);
    }
    m.on('style.load', () => onStyleLoad(m));
    m.on('dragend', () => {
      lastDragEnd.current = Date.now();
    });
    return m;
  });

  // Create the map when its element appears, and remove it when the element goes.
  const hostRef = useCallback(
    (node: React.ComponentRef<typeof View> | null) => {
      if (node && !instance.current) {
        instance.current = create(node as unknown as HTMLElement);
        setMap(instance.current);
        setZoom(instance.current.getZoom());
      } else if (!node && instance.current) {
        layer.clear();
        instance.current.remove();
        instance.current = null;
        setMap(null);
      }
    },
    [create, layer]
  );

  // Re-cluster when the zoom changes (at most once a frame while zooming).
  useEffect(() => {
    if (!map) return;
    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setZoom(map.getZoom());
      });
    };
    map.on('zoom', update);
    map.on('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      map.off('zoom', update);
      map.off('resize', update);
    };
  }, [map]);

  // Light and dark map styles follow the app theme.
  useEffect(() => {
    if (!map || appliedStyle.current === styleUrl) return;
    appliedStyle.current = styleUrl;
    // A full reload (not a diff), so 'style.load' fires and adjustStyle runs again.
    map.setStyle(styleUrl, { diff: false });
  }, [map, styleUrl]);

  // Tapping the empty map clears the selection (taps on pins are handled by the pins).
  const select = useLatestCallback((c: HostCharger | null) => onSelect?.(c));
  useEffect(() => {
    if (!map) return;
    const onClick = (e: MapMouseEvent) => {
      const target = e.originalEvent.target as Element | null;
      if (target?.closest?.('.maplibregl-marker')) return;
      select(null);
    };
    map.on('click', onClick);
    return () => {
      map.off('click', onClick);
    };
  }, [map, select]);

  // Keep the map credit above whatever covers the bottom of the map, and clear of the buttons on the right.
  useEffect(() => {
    const corner = map?.getContainer().querySelector<HTMLElement>('.maplibregl-ctrl-bottom-left');
    if (!corner) return;
    corner.style.bottom = `${insets.bottom}px`;
    corner.style.maxWidth = `calc(100% - ${insets.right}px)`;
  }, [map, insets.bottom, insets.right]);

  const go = useCallback(
    (cam: Camera, animated = true) => {
      if (!map) return;
      const target = { center: [cam.lng, cam.lat] as [number, number], zoom: zoomFor(clampKpp(cam.kmPerPx), cam.lat) };
      if (animated && !reduced) map.easeTo({ ...target, duration: 450 });
      else map.jumpTo(target);
    },
    [map, reduced]
  );

  const zoomToCluster = (items: HostCharger[]) => {
    if (!map) return;
    const next = fitCamera(
      items.map((i) => i.coordinates),
      sizeOf(map),
      insetsRef.current,
      { minKmPerPx: 0.0015 }
    );
    // Points that cannot be separated further: just zoom in.
    if (zoomFor(next.kmPerPx, next.lat) > map.getZoom() + 0.25) go(next);
    else map.easeTo({ zoom: map.getZoom() + 1.5, center: [centroid(items).lng, centroid(items).lat], duration: reduced ? 0 : 450 });
  };

  useImperativeHandle(
    ref,
    () => ({
      fit: (points, opts) => {
        if (!map) return;
        go(fitCamera(points, sizeOf(map), insetsRef.current, { minKmPerPx: opts?.minKmPerPx }), opts?.animated ?? true);
      },
      centerOn: (point, kmPerPx) => {
        if (!map) return;
        const current = kmPerPxAt(map.getZoom(), map.getCenter().lat);
        go(centerCamera(point, kmPerPx ?? Math.min(current, 0.02), insetsRef.current));
      },
      zoomBy: (factor) => {
        map?.easeTo({ zoom: map.getZoom() + Math.log2(factor), duration: reduced ? 0 : 300 });
      },
      isVisible: (point) => {
        if (!map) return false;
        const p = map.project([point.lng, point.lat]);
        const s = sizeOf(map);
        const i = insetsRef.current;
        return p.x >= i.left && p.x <= s.width - i.right && p.y >= i.top && p.y <= s.height - i.bottom;
      },
    }),
    [map, go, reduced]
  );

  // Lay out the markers for the current zoom. Clustering is in screen space, so panning alone never changes it.
  const slots: Slot[] = [];
  if (map) {
    if (approximateArea) {
      const radiusPx = Math.max(28, approximateArea.radiusKm / kmPerPxAt(zoom, approximateArea.center.lat));
      slots.push({ kind: 'area', key: 'area', at: approximateArea.center, radiusPx });
    }
    if (userLocation) slots.push({ kind: 'user', key: 'user', at: userLocation });
    const points = chargers.map((c) => {
      const p = map.project([c.coordinates.lng, c.coordinates.lat]);
      return { item: c, x: p.x, y: p.y };
    });
    for (const c of clusterPoints(points, CLUSTER_RADIUS_PX, selectedId)) {
      if (c.items.length === 1) {
        const charger = c.items[0]!;
        slots.push({ kind: 'pin', key: charger.id, at: charger.coordinates, charger, selected: charger.id === selectedId });
      } else {
        slots.push({ kind: 'cluster', key: `cluster:${c.key}`, at: centroid(c.items), items: c.items });
      }
    }
  }

  useLayoutEffect(() => {
    if (map) layer.sync(map, slots);
  });

  const pressPin = (charger: HostCharger) => {
    // Letting go of a drag that started on a pin is not a tap.
    if (Date.now() - lastDragEnd.current < 300) return;
    select(charger);
  };

  const renderSlot = (s: Slot) => {
    switch (s.kind) {
      case 'pin':
        return <ChargerPinBody charger={s.charger} selected={s.selected} onPress={onSelect ? () => pressPin(s.charger) : undefined} />;
      case 'cluster':
        return <ClusterBody count={s.items.length} onPress={() => zoomToCluster(s.items)} />;
      case 'user':
        return <UserDot />;
      case 'area':
        return (
          <View pointerEvents="none" style={{ width: s.radiusPx * 2, height: s.radiusPx * 2 }}>
            <View style={[StyleSheet.absoluteFill, { borderRadius: s.radiusPx, backgroundColor: t.colors.primary, opacity: 0.16 }]} />
            <View style={[StyleSheet.absoluteFill, { borderRadius: s.radiusPx, borderWidth: 2, borderColor: t.colors.primary }]} />
          </View>
        );
    }
  };

  return (
    <View
      style={[styles.root, { backgroundColor: t.isDark ? t.colors.background : t.colors.surfaceMuted }, style]}
      accessibilityLabel={accessibilityLabel ?? 'Map of chargers'}
    >
      <View ref={hostRef} style={styles.host} />
      {slots.map((s) => createPortal(renderSlot(s), layer.element(s.key), s.key))}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  host: { flex: 1 },
});
