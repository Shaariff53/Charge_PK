import React, { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import type { ChargerConnectorType, EVVehicle } from '@/types';
import { Chip, Icon, IconButton, Sheet, Text, makeStyles, useTheme } from '@/ui';
import { CITY_OPTIONS, cityLabel, type CityFilter, type ExploreFilters } from './chargerUtils';

/** Floating search field for the map (the kit's TextField needs a visible label, which a map search bar does not have). */
export function SearchBar({ value, onChange, floating = true }: { value: string; onChange: (v: string) => void; floating?: boolean }) {
  const t = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.search, floating && t.elevation(2), focused && styles.searchFocused]}>
      <Icon name="search" size="md" tone="secondary" />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Search area, charger or host"
        placeholderTextColor={t.colors.textTertiary}
        selectionColor={t.colors.primary}
        accessibilityLabel="Search chargers"
        returnKeyType="search"
        autoCorrect={false}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[t.text.body, styles.input, { color: t.colors.text }]}
      />
      {value.length > 0 ? <IconButton icon="close-circle" accessibilityLabel="Clear search" size={36} tone="tertiary" onPress={() => onChange('')} /> : null}
    </View>
  );
}

/** A chip that opens a list of choices (shows a chevron). */
function MenuChip({ label, selected, icon, onPress, floating }: { label: string; selected: boolean; icon: 'location-outline'; onPress: () => void; floating: boolean }) {
  const t = useTheme();
  const fg = selected ? t.colors.textOnPrimary : t.colors.text;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={`City: ${label}`}
      accessibilityHint="Opens a list of cities"
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.space.xs,
          minHeight: 36,
          paddingLeft: t.space.md,
          paddingRight: t.space.sm,
          borderRadius: t.radius.full,
          borderWidth: 1,
          borderColor: selected ? t.colors.primary : t.colors.borderStrong,
          backgroundColor: selected ? t.colors.primary : pressed ? t.colors.surfaceMuted : t.colors.surface,
        },
        floating && t.elevation(1),
      ]}
    >
      <Icon name={icon} size="sm" color={fg} />
      <Text variant="subhead" style={{ color: fg }} numberOfLines={1}>
        {label}
      </Text>
      <Icon name="chevron-down" size="sm" color={fg} />
    </Pressable>
  );
}

export interface FilterChipsProps {
  filters: ExploreFilters;
  onChange: (next: ExploreFilters) => void;
  vehicle?: EVVehicle;
  /** Floating over the map (adds a shadow) or inside a panel. */
  floating?: boolean;
  /** Wrap onto several lines instead of scrolling sideways (wide panel). */
  wrap?: boolean;
}

/** City, my vehicle, availability, solar, fast, connector and saved filters. */
export function FilterChips({ filters, onChange, vehicle, floating = true, wrap = false }: FilterChipsProps) {
  const t = useTheme();
  const styles = useStyles();
  const [cityOpen, setCityOpen] = useState(false);
  const set = (patch: Partial<ExploreFilters>) => onChange({ ...filters, ...patch });
  const toggleConnector = (c: ChargerConnectorType) =>
    set({ connectors: filters.connectors.includes(c) ? filters.connectors.filter((x) => x !== c) : [...filters.connectors, c] });
  const shadow = floating ? t.elevation(1) : null;

  const chips = (
    <>
      <MenuChip label={cityLabel(filters.city)} selected={filters.city !== 'all'} icon="location-outline" onPress={() => setCityOpen(true)} floating={floating} />
      {vehicle ? (
        <Chip label={`Fits my ${vehicle.model}`} icon="car-sport-outline" selected={filters.myVehicle} onPress={() => set({ myVehicle: !filters.myVehicle })} style={shadow} />
      ) : null}
      <Chip label="Available now" icon="flash-outline" selected={filters.availableNow} onPress={() => set({ availableNow: !filters.availableNow })} style={shadow} />
      <Chip label="Solar" icon="sunny-outline" selected={filters.solar} onPress={() => set({ solar: !filters.solar })} style={shadow} />
      <Chip label="Fast 50 kW+" icon="speedometer-outline" selected={filters.fast} onPress={() => set({ fast: !filters.fast })} style={shadow} />
      <Chip label="Type 2" selected={filters.connectors.includes('Type 2')} onPress={() => toggleConnector('Type 2')} style={shadow} />
      <Chip label="CCS 2" selected={filters.connectors.includes('CCS 2')} onPress={() => toggleConnector('CCS 2')} style={shadow} />
      <Chip label="Saved" icon="heart-outline" selected={filters.saved} onPress={() => set({ saved: !filters.saved })} style={shadow} />
    </>
  );

  return (
    <>
      {wrap ? (
        <View style={styles.wrap}>{chips}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.row} style={styles.rowScroll}>
          {chips}
        </ScrollView>
      )}
      <Sheet visible={cityOpen} onClose={() => setCityOpen(false)} title="City" subtitle="Show chargers in one city or along the M-2">
        <View accessibilityRole="radiogroup">
          {CITY_OPTIONS.map((c: CityFilter) => {
            const on = filters.city === c;
            return (
              <Pressable
                key={c}
                onPress={() => {
                  set({ city: c });
                  setCityOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && { backgroundColor: t.colors.pressed }]}
              >
                <Icon name={c === 'M-2 Motorway' ? 'car-outline' : c === 'all' ? 'globe-outline' : 'business-outline'} size="md" tone={on ? 'primary' : 'secondary'} />
                <Text variant="body" weight={on ? 'semibold' : 'regular'} style={styles.optionText}>
                  {cityLabel(c)}
                </Text>
                {on ? <Icon name="checkmark-circle" size="lg" tone="primary" /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

const useStyles = makeStyles((t) => ({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    minHeight: 52,
    paddingLeft: t.space.lg,
    paddingRight: t.space.xs,
    borderRadius: t.radius.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  searchFocused: { borderColor: t.colors.primary },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: t.space.sm, outlineStyle: 'none' } as object,
  rowScroll: { flexGrow: 0, overflow: 'visible' },
  row: { gap: t.space.sm, paddingHorizontal: t.space.lg, paddingVertical: t.space.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: t.space.md, minHeight: 56, paddingHorizontal: t.space.md, borderRadius: t.radius.md },
  optionOn: { backgroundColor: t.colors.primarySoft },
  optionText: { flex: 1 },
}));
