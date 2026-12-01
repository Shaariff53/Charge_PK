import React, { memo, useEffect, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { formatPaisa, type HostCharger } from '@/types';
import { Icon, Text, useReducedMotion, useTheme } from '@/ui';

/**
 * Marker designs shared by the web and phone maps. Each one is drawn at its own size; the map
 * engine places it (pins by the dot at their bottom centre, the others by their centre).
 * With `onPress` a marker is its own button (web); without, the native marker handles taps.
 */

const NATIVE = Platform.OS !== 'web';

/** Space under a pin's dot centre, so engines can anchor the pin on its dot. */
export const PIN_DOT_OFFSET = 5;

export function chargerPinLabel(charger: HostCharger, selected = false): string {
  return `${charger.name}, ${charger.available ? 'available' : 'in use'}, ${formatPaisa(charger.ratePerKwhPaisa)} per kilowatt hour${selected ? ', selected' : ''}`;
}

export const ChargerPinBody = memo(function ChargerPinBody({ charger, selected, onPress }: { charger: HostCharger; selected: boolean; onPress?: () => void }) {
  const t = useTheme();
  const status = charger.available ? t.colors.successSolid : t.colors.warning;
  const icon = !charger.available ? 'time' : charger.isSolarNetMetered ? 'sunny' : 'flash';
  const bg = selected ? t.colors.primary : t.colors.surfaceRaised;
  const fg = selected ? t.colors.textOnPrimary : t.colors.text;
  const pill = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    height: selected ? 36 : 32,
    paddingLeft: 4,
    paddingRight: 10,
    borderRadius: 18,
    backgroundColor: bg,
    borderWidth: selected ? 2 : 1,
    borderColor: selected ? t.colors.surface : t.colors.border,
    ...t.elevation(selected ? 3 : 2),
  };
  const content = (
    <>
      <View style={{ width: selected ? 26 : 24, height: selected ? 26 : 24, borderRadius: 13, backgroundColor: status, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={14} color={t.isDark ? t.colors.background : t.colors.textOnDark} />
      </View>
      <Text variant="caption" weight="bold" tabular style={{ color: fg }}>
        {formatPaisa(charger.ratePerKwhPaisa)}
      </Text>
    </>
  );
  return (
    <View pointerEvents="box-none" style={{ alignItems: 'center', paddingHorizontal: 4, paddingTop: 4 }}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          accessibilityLabel={chargerPinLabel(charger, selected)}
          style={({ pressed }) => [pill, { opacity: pressed ? 0.85 : 1 }]}
        >
          {content}
        </Pressable>
      ) : (
        <View style={pill}>{content}</View>
      )}
      <View
        pointerEvents="none"
        style={{ marginTop: 3, width: 10, height: 10, borderRadius: 5, backgroundColor: selected ? t.colors.primary : status, borderWidth: 2, borderColor: t.colors.surface }}
      />
    </View>
  );
});

export function ClusterBody({ count, onPress }: { count: number; onPress?: () => void }) {
  const t = useTheme();
  const d = count > 9 ? 48 : 42;
  const bubble = {
    width: d,
    height: d,
    borderRadius: d / 2,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.colors.primary,
    borderWidth: 3,
    borderColor: t.colors.surface,
    ...t.elevation(2),
  };
  const label = (
    <Text variant="label" weight="bold" tabular style={{ color: t.colors.textOnPrimary }}>
      {count}
    </Text>
  );
  return (
    <View style={{ padding: 4 }}>
      {onPress ? (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`${count} chargers here. Zoom in`}
          style={({ pressed }) => [bubble, { opacity: pressed ? 0.85 : 1 }]}
        >
          {label}
        </Pressable>
      ) : (
        <View style={bubble}>{label}</View>
      )}
    </View>
  );
}

/** "You are here" dot. Pulses on web; still on phones, where marker views are snapshots. */
export function UserDot({ pulse: pulseOn = !NATIVE }: { pulse?: boolean }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const animate = pulseOn && !reduced;
  const pulse = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!animate) return;
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: NATIVE }));
    loop.start();
    return () => loop.stop();
  }, [pulse, animate]);
  return (
    <View pointerEvents="none" accessible accessibilityLabel="Your location" style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: t.colors.info,
          opacity: animate ? pulse.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0] }) : 0.15,
          transform: [{ scale: animate ? pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) : 0.6 }],
        }}
      />
      <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: t.colors.info, borderWidth: 3, borderColor: t.colors.surface, ...t.elevation(2) }} />
    </View>
  );
}
