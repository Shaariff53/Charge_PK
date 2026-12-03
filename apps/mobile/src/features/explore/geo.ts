/**
 * Map geometry shared by the web and phone maps: a local projection (accurate at city scale),
 * camera fitting that keeps points clear of floating UI, marker clustering and distances.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

/** Map camera: the geographic centre and the scale in km per screen pixel. */
export interface Camera {
  lat: number;
  lng: number;
  kmPerPx: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export const KM_PER_DEG = 111.32;
export const MIN_KM_PER_PX = 0.00026; // closest zoom: street level, 390 px ~ 100 m
export const MAX_KM_PER_PX = 4.5; // farthest zoom: the whole country

/** City centres, used to frame the map before the phone's location is known. */
export const CITY_CENTERS: Record<string, LatLng> = {
  Lahore: { lat: 31.5204, lng: 74.3587 },
  Karachi: { lat: 24.8607, lng: 67.0011 },
  Islamabad: { lat: 33.6844, lng: 73.0479 },
  Rawalpindi: { lat: 33.5651, lng: 73.0169 },
  Faisalabad: { lat: 31.418, lng: 73.0791 },
  Multan: { lat: 30.1575, lng: 71.5249 },
  Peshawar: { lat: 34.0151, lng: 71.5249 },
  'M-2 Corridor': { lat: 32.4557, lng: 72.8882 },
};

const rad = (d: number) => (d * Math.PI) / 180;
export const clampKpp = (k: number) => Math.min(MAX_KM_PER_PX, Math.max(MIN_KM_PER_PX, k));

export function project(p: LatLng, cam: Camera, size: Size): { x: number; y: number } {
  const cos = Math.cos(rad(cam.lat));
  return {
    x: size.width / 2 + ((p.lng - cam.lng) * KM_PER_DEG * cos) / cam.kmPerPx,
    y: size.height / 2 - ((p.lat - cam.lat) * KM_PER_DEG) / cam.kmPerPx,
  };
}

export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * The camera that shows every point inside the part of the map not covered by overlays
 * (the search bar on top, the sheet at the bottom).
 */
export function fitCamera(points: LatLng[], size: Size, insets: Insets, opts: { padding?: number; minKmPerPx?: number } = {}): Camera {
  const pad = opts.padding ?? 56;
  const minK = opts.minKmPerPx ?? 0.012;
  if (points.length === 0) return { ...CITY_CENTERS.Lahore!, kmPerPx: 0.03 };
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const cLat = (minLat + maxLat) / 2;
  const cLng = (minLng + maxLng) / 2;
  const cos = Math.cos(rad(cLat));
  // Pins stand above their point and are ~90 px wide, so leave more room at the top and sides.
  const padTop = pad + 8;
  const padBottom = Math.round(pad / 2);
  const availW = Math.max(80, size.width - insets.left - insets.right - pad * 2);
  const availH = Math.max(80, size.height - insets.top - insets.bottom - padTop - padBottom);
  const spanX = (maxLng - minLng) * KM_PER_DEG * cos;
  const spanY = (maxLat - minLat) * KM_PER_DEG;
  const kmPerPx = clampKpp(Math.max(spanX / availW, spanY / availH, minK));
  const offX = (insets.left - insets.right) / 2;
  const offY = (insets.top + padTop - insets.bottom - padBottom) / 2;
  return {
    kmPerPx,
    lat: cLat + (offY * kmPerPx) / KM_PER_DEG,
    lng: cLng - (offX * kmPerPx) / (KM_PER_DEG * cos),
  };
}

/** Camera centred on one point inside the uncovered area, at a given scale. */
export function centerCamera(p: LatLng, kmPerPx: number, insets: Insets): Camera {
  const cos = Math.cos(rad(p.lat));
  const offX = (insets.left - insets.right) / 2;
  const offY = (insets.top - insets.bottom) / 2;
  return { kmPerPx, lat: p.lat + (offY * kmPerPx) / KM_PER_DEG, lng: p.lng - (offX * kmPerPx) / (KM_PER_DEG * cos) };
}

/* ---------- Clustering ---------- */

export interface Cluster<T> {
  key: string;
  x: number;
  y: number;
  items: T[];
}

/** Greedy screen-space clustering: markers closer than `radius` px merge into one bubble. */
export function clusterPoints<T extends { id: string }>(items: { item: T; x: number; y: number }[], radius: number, keepApart?: string | null): Cluster<T>[] {
  const clusters: Cluster<T>[] = [];
  for (const p of items) {
    const near = p.item.id === keepApart ? undefined : clusters.find((c) => !c.items.some((i) => i.id === keepApart) && Math.abs(c.x - p.x) < radius * 1.5 && Math.abs(c.y - p.y) < radius * 0.8);
    if (near) {
      const n = near.items.length;
      near.x = (near.x * n + p.x) / (n + 1);
      near.y = (near.y * n + p.y) / (n + 1);
      near.items.push(p.item);
      near.key += `|${p.item.id}`;
    } else {
      clusters.push({ key: p.item.id, x: p.x, y: p.y, items: [p.item] });
    }
  }
  return clusters;
}

/* ---------- Privacy ---------- */

function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Moves a point by a fixed, repeatable amount (about 150 to 300 m), so a preview never shows the exact house. */
export function fuzz(p: LatLng, seed: string): LatLng {
  const n = [...seed].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const ang = hash(n) * Math.PI * 2;
  const km = 0.15 + hash(n + 1) * 0.15;
  return {
    lat: p.lat + (Math.sin(ang) * km) / KM_PER_DEG,
    lng: p.lng + (Math.cos(ang) * km) / (KM_PER_DEG * Math.cos(rad(p.lat))),
  };
}
