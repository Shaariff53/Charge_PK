import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, ScrollView, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import type { EVVehicle, HostCharger } from '@/types';
import { InteractiveMap, type MapHandle } from '@/components/InteractiveMap';
import { useUserLocation } from '@/hooks/useUserLocation';
import { useAppStore } from '@/store/appStore';
import { Button, EmptyState, ErrorState, IconButton, Row, Stack, Text, makeStyles, useTheme, useToast } from '@/ui';
import { ChargerCard, ChargerCardSkeleton } from '@/features/explore/ChargerCard';
import { FilterChips, SearchBar } from '@/features/explore/FilterBar';
import { MapSheet } from '@/features/explore/MapSheet';
import { DEFAULT_FILTERS, activeFilterCount, applyFilters, formatKm, hasDistance, type ExploreFilters } from '@/features/explore/chargerUtils';
import { CITY_CENTERS, distanceKm, fitCamera, type LatLng } from '@/features/explore/geo';

export interface ExploreScreenProps {
  chargers: HostCharger[];
  defaultVehicle?: EVVehicle;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onOpenCharger: (charger: HostCharger) => void;
  /** Start with the list open instead of the map. */
  initialExpanded?: boolean;
}

const WIDE = 900;
const NEARBY_KM = 25;

/** Map-first charger discovery: a full-screen map with a draggable list sheet (side panel on wide screens). */
export function ExploreScreen({ chargers, defaultVehicle, isLoading, isError, onRetry, onOpenCharger, initialExpanded = false }: ExploreScreenProps) {
  const t = useTheme();
  const styles = useStyles();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const favorites = useAppStore((s) => s.favorites);
  const profileCity = useAppStore((s) => s.user?.city);
  const { coords, requestPermission, loading: locating } = useUserLocation();

  const mapRef = useRef<MapHandle>(null);
  const [filters, setFilters] = useState<ExploreFilters>(DEFAULT_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(initialExpanded);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [overlayH, setOverlayH] = useState(124);
  const [sheetHeaderH, setSheetHeaderH] = useState(84);
  const [firstItemH, setFirstItemH] = useState(128);
  // "Show my location" was pressed before we knew where the phone is: centre once we do.
  const pendingLocate = useRef(false);
  const sheetY = useState(() => new Animated.Value(2000))[0];

  // Where we measure from: the phone's real location, or (until location is on) the centre of the
  // driver's city. Distances and the "you are here" dot only show for a real location.
  const here: LatLng | null = coords ? { lat: coords.latitude, lng: coords.longitude } : null;
  const user: LatLng = here ?? CITY_CENTERS[profileCity ?? ''] ?? CITY_CENTERS.Lahore!;

  const results = useMemo(() => {
    const list = applyFilters(chargers, filters, defaultVehicle, favorites).map((c) => ({
      charger: c,
      // Real distance once we know where the phone is; otherwise the listing's distance from the saved area.
      km: coords ? distanceKm({ lat: coords.latitude, lng: coords.longitude }, c.coordinates) : -1,
    }));
    return coords ? list.sort((a, b) => a.km - b.km) : list.sort((a, b) => a.charger.name.localeCompare(b.charger.name));
  }, [chargers, filters, defaultVehicle, favorites, coords]);

  const resultChargers = useMemo(() => results.map((r) => r.charger), [results]);
  const selected = results.find((r) => r.charger.id === selectedId) ?? null;
  const ordered = selected && !wide ? [selected, ...results.filter((r) => r !== selected)] : results;
  const filterCount = activeFilterCount(filters);
  const peekHeight = Math.round(sheetHeaderH + firstItemH + t.space.sm);
  const mapInsets = wide ? { top: 24, bottom: selected ? 190 : 24, left: 0, right: 72 } : { top: overlayH, bottom: peekHeight, left: 24, right: 72 };

  // If a filter hides the selected charger, drop the selection.
  if (selectedId && !selected) setSelectedId(null);

  const nearbyPoints = useCallback(
    (list: HostCharger[]) => {
      const near = list.filter((c) => distanceKm(user, c.coordinates) <= NEARBY_KM).map((c) => c.coordinates);
      return near.length > 0 ? [user, ...near] : list.length > 0 ? list.map((c) => c.coordinates) : [user];
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user.lat, user.lng]
  );

  // Frame the map once the chargers arrive, and again whenever the city changes.
  const framed = useRef<string | null>(null);
  useEffect(() => {
    if (isLoading || area.width === 0) return;
    const key = `${filters.city}`;
    if (framed.current === key) return;
    framed.current = key;
    mapRef.current?.fit(filters.city === 'all' ? nearbyPoints(resultChargers) : resultChargers.map((c) => c.coordinates), { animated: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, filters.city, area.width, resultChargers]);

  // When other filters leave nothing on screen, show what is left.
  useEffect(() => {
    if (isLoading || resultChargers.length === 0 || !mapRef.current) return;
    if (!resultChargers.some((c) => mapRef.current!.isVisible(c.coordinates))) {
      mapRef.current.fit(resultChargers.map((c) => c.coordinates));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultChargers]);

  useEffect(() => {
    if (pendingLocate.current && coords) {
      mapRef.current?.centerOn({ lat: coords.latitude, lng: coords.longitude }, 0.012);
      pendingLocate.current = false;
    }
  }, [coords]);

  const locateMe = async () => {
    // A position we already have is shown straight away; a new one only once it arrives.
    if (coords) mapRef.current?.centerOn({ lat: coords.latitude, lng: coords.longitude }, 0.012);
    else pendingLocate.current = true;
    const granted = await requestPermission();
    if (!granted) {
      pendingLocate.current = false;
      toast({ message: 'Location is off, so the map shows your saved area. Turn on location to see chargers around you.', tone: 'warning', icon: 'locate-outline' });
      mapRef.current?.centerOn(user, 0.012);
    }
  };

  const selectOnMap = (c: HostCharger | null) => {
    setSelectedId(c?.id ?? null);
    if (c && !wide) setExpanded(false);
  };

  const clearAll = () => setFilters({ ...DEFAULT_FILTERS, myVehicle: false });

  const onAreaLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (w !== area.width || h !== area.height) setArea({ width: w, height: h });
  };

  /* ---------- Pieces ---------- */

  const title = isLoading
    ? 'Finding chargers'
    : `${results.length} ${results.length === 1 ? 'charger' : 'chargers'}`;
  const where = filters.city !== 'all' ? `In ${filters.city}` : null;
  const subtitle = isLoading
    ? 'Looking around you'
    : isError
      ? 'Could not load chargers'
      : selected
        ? 'Selected on the map'
        : results[0]
          ? hasDistance(results[0].km)
            ? where
              ? `${where}, nearest ${formatKm(results[0].km)} away`
              : `Nearest is ${formatKm(results[0].km)} away`
            : `${results.length} ${results.length === 1 ? 'charger' : 'chargers'}${where ? ` ${where.toLowerCase()}` : ''} · turn on location for distances`
          : where
            ? `${where} with these filters`
            : 'None with these filters';

  const sheetHeader = (
    <Row gap="sm" style={styles.sheetHeader}>
      <Stack flex={1} gap="xxs">
        <Text variant="title3" accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={2}>
          {subtitle}
        </Text>
      </Stack>
      {filterCount > 0 && !selected ? <Button title="Clear" variant="ghost" size="sm" onPress={() => setFilters({ ...DEFAULT_FILTERS, query: filters.query })} /> : null}
      {selected ? (
        <IconButton icon="close" variant="tonal" size={40} accessibilityLabel="Clear selection" onPress={() => setSelectedId(null)} />
      ) : !wide ? (
        <Button
          title={expanded ? 'Map' : 'List'}
          icon={expanded ? 'map-outline' : 'list-outline'}
          variant="secondary"
          size="sm"
          onPress={() => setExpanded(!expanded)}
          accessibilityLabel={expanded ? 'Show the map' : 'Show the list of chargers'}
        />
      ) : null}
    </Row>
  );

  const measureFirst = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (Math.abs(h - firstItemH) > 1) setFirstItemH(h);
  };

  const listItems = (list: typeof results, highlight: boolean) => {
    if (isLoading) {
      return [0, 1, 2].map((i) => (
        <View key={i} onLayout={i === 0 ? measureFirst : undefined}>
          <ChargerCardSkeleton />
        </View>
      ));
    }
    if (isError) {
      return (
        <View onLayout={measureFirst}>
          <ErrorState compact title="Chargers did not load" message="Check your connection and try again." onAction={onRetry} />
        </View>
      );
    }
    if (list.length === 0) {
      return (
        <View onLayout={measureFirst}>
          <EmptyState compact icon="funnel-outline" title="No chargers match these filters" message="Try another city or turn off a filter or two." actionLabel="Clear filters" onAction={clearAll} />
        </View>
      );
    }
    return list.map((r, i) => (
      <View key={r.charger.id} onLayout={i === 0 ? measureFirst : undefined}>
        {highlight && i === 1 && selected ? (
          <Text variant="overline" tone="tertiary" style={styles.listLabel}>
            Other chargers
          </Text>
        ) : null}
        <ChargerCard charger={r.charger} distanceKm={r.km} vehicle={defaultVehicle} selected={r.charger.id === selectedId} onPress={() => onOpenCharger(r.charger)} />
      </View>
    ));
  };

  const map = (
    <InteractiveMap
      ref={mapRef}
      chargers={resultChargers}
      selectedId={selectedId}
      onSelect={selectOnMap}
      userLocation={here}
      insets={mapInsets}
      initialCamera={(size, insets) => fitCamera(nearbyPoints(chargers), size, insets)}
    />
  );

  const controls = (
    <Stack gap="sm">
      <IconButton icon={locating ? 'hourglass-outline' : 'locate'} variant="outline" size={48} accessibilityLabel="Show my location" onPress={locateMe} disabled={locating} />
      <IconButton
        icon="scan-outline"
        variant="outline"
        size={48}
        accessibilityLabel="Show all chargers on the map"
        onPress={() => mapRef.current?.fit(resultChargers.length ? [user, ...resultChargers.map((c) => c.coordinates)] : [user])}
      />
      {wide ? (
        <>
          <IconButton icon="add" variant="outline" size={48} accessibilityLabel="Zoom in" onPress={() => mapRef.current?.zoomBy(2)} />
          <IconButton icon="remove" variant="outline" size={48} accessibilityLabel="Zoom out" onPress={() => mapRef.current?.zoomBy(0.5)} />
        </>
      ) : null}
    </Stack>
  );

  /* ---------- Wide: side panel + map ---------- */

  if (wide) {
    return (
      <View style={styles.wideRoot}>
        <View style={styles.panel}>
          <View style={styles.panelTop}>
            <SearchBar value={filters.query} onChange={(query) => setFilters({ ...filters, query })} floating={false} />
            <FilterChips filters={filters} onChange={setFilters} vehicle={defaultVehicle} floating={false} wrap />
          </View>
          <View style={styles.panelDivider} />
          {sheetHeader}
          <ScrollView contentContainerStyle={styles.panelList} keyboardShouldPersistTaps="handled">
            {listItems(results, false)}
          </ScrollView>
        </View>
        <View style={styles.flex} onLayout={onAreaLayout}>
          {map}
          <View style={styles.wideControls} pointerEvents="box-none">
            {controls}
          </View>
          {selected ? (
            <View style={styles.floatingCard} pointerEvents="box-none">
              <View style={[styles.floatingCardInner, t.elevation(3)]}>
                <ChargerCard charger={selected.charger} distanceKm={selected.km} vehicle={defaultVehicle} selected onPress={() => onOpenCharger(selected.charger)} />
              </View>
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  /* ---------- Phone: map + floating search + bottom sheet ---------- */

  const range = Math.max(0, area.height - overlayH - 4 - peekHeight);
  const controlsOpacity = sheetY.interpolate({ inputRange: [Math.max(0, range - 80), Math.max(1, range)], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <View style={styles.flex} onLayout={onAreaLayout}>
      {map}
      <View
        style={styles.overlay}
        pointerEvents="box-none"
        onLayout={(e) => {
          const h = Math.round(e.nativeEvent.layout.height);
          if (Math.abs(h - overlayH) > 1) setOverlayH(h);
        }}
      >
        <View style={styles.searchWrap}>
          <SearchBar value={filters.query} onChange={(query) => setFilters({ ...filters, query })} />
        </View>
        <FilterChips filters={filters} onChange={setFilters} vehicle={defaultVehicle} />
      </View>
      {area.height > 0 ? (
        <>
          <Animated.View pointerEvents={expanded ? 'none' : 'box-none'} style={[styles.controls, { bottom: peekHeight + t.space.md, opacity: controlsOpacity }]}>
            {controls}
          </Animated.View>
          <MapSheet
            areaHeight={area.height}
            topOffset={overlayH + 4}
            peekHeight={peekHeight}
            expanded={expanded}
            onExpandedChange={setExpanded}
            translateY={sheetY}
            header={sheetHeader}
            onHeaderLayout={(h) => {
              if (Math.abs(h - sheetHeaderH) > 1) setSheetHeaderH(Math.round(h));
            }}
          >
            {listItems(ordered, true)}
          </MapSheet>
        </>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1, overflow: 'hidden' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: t.space.sm, paddingBottom: t.space.sm, gap: t.space.sm },
  searchWrap: { paddingHorizontal: t.space.lg },
  controls: { position: 'absolute', right: t.space.lg },
  sheetHeader: { paddingHorizontal: t.space.lg, paddingBottom: t.space.md, minHeight: 56 },
  listLabel: { marginBottom: t.space.sm, marginTop: t.space.xs },
  wideRoot: { flex: 1, flexDirection: 'row' },
  panel: { width: 420, backgroundColor: t.colors.surface, borderRightWidth: 1, borderRightColor: t.colors.border },
  panelTop: { padding: t.space.lg, gap: t.space.md },
  panelDivider: { height: 1, backgroundColor: t.colors.border, marginBottom: t.space.md },
  panelList: { paddingHorizontal: t.space.lg, paddingBottom: t.space.xxl, gap: t.space.md },
  wideControls: { position: 'absolute', top: t.space.lg, right: t.space.lg },
  floatingCard: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', alignItems: 'center', padding: t.space.xl },
  floatingCardInner: { width: '100%', maxWidth: 440, borderRadius: t.radius.lg, backgroundColor: t.colors.surface },
}));
