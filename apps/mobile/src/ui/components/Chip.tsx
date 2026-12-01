import React from 'react';
import { Pressable, Switch as RNSwitch, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** Small count after the label. */
  count?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Filter chip. Selected chips are filled; unselected are outlined. */
export function Chip({ label, selected = false, onPress, icon, count, disabled, style }: ChipProps) {
  const t = useTheme();
  const fg = selected ? t.colors.textOnPrimary : t.colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      hitSlop={6}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.space.xs,
          minHeight: 36,
          paddingHorizontal: t.space.md,
          borderRadius: t.radius.full,
          borderWidth: 1,
          borderColor: selected ? t.colors.primary : t.colors.borderStrong,
          backgroundColor: selected ? t.colors.primary : pressed ? t.colors.surfaceMuted : t.colors.surface,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size="sm" color={fg} /> : null}
      <Text variant="subhead" style={{ color: fg }} numberOfLines={1}>
        {label}
      </Text>
      {count !== undefined ? (
        <Text variant="caption" style={{ color: selected ? fg : t.colors.textTertiary }} tabular>
          {count}
        </Text>
      ) : null}
    </Pressable>
  );
}

export interface SegmentedControlProps<T extends string> {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
}

/** Two to four mutually exclusive views, e.g. Upcoming / Past. */
export function SegmentedControl<T extends string>({ options, value, onChange, accessibilityLabel }: SegmentedControlProps<T>) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={{ flexDirection: 'row', backgroundColor: t.colors.surfaceMuted, borderRadius: t.radius.md, padding: 4, gap: 4 }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[
              {
                flex: 1,
                minHeight: 40,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: t.radius.sm,
                paddingHorizontal: t.space.sm,
                // Dark mode: a tinted selection, since a slightly lighter grey is hard to see.
                backgroundColor: active ? (t.isDark ? t.colors.primarySoft : t.colors.surfaceRaised) : 'transparent',
              },
              active && t.elevation(1),
            ]}
          >
            <Text
              variant="subhead"
              weight={active ? 'semibold' : 'medium'}
              tone={active ? 'default' : 'secondary'}
              style={active && t.isDark ? { color: t.colors.primarySoftText } : undefined}
              numberOfLines={1}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export interface SwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel: string;
}

export function Switch({ value, onValueChange, disabled, accessibilityLabel }: SwitchProps) {
  const t = useTheme();
  return (
    <RNSwitch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      trackColor={{ false: t.colors.borderStrong, true: t.colors.primary }}
      // Always a light knob, so it stands out on the coloured track in both themes.
      thumbColor={t.colors.textOnDark}
      ios_backgroundColor={t.colors.borderStrong}
      {...({ activeThumbColor: t.colors.textOnDark } as object)}
    />
  );
}
