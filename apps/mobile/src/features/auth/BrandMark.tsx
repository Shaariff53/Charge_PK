import React from 'react';
import { View } from 'react-native';
import { Icon, Text, useTheme, type TextVariant } from '@/ui';

/** The Charge.pk mark: a lightning bolt on an electric-cyan tile. */
export function BrandMark({ size = 64 }: { size?: number }) {
  const t = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.3),
          backgroundColor: t.colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        t.elevation(2),
      ]}
    >
      <Icon name="flash" size={Math.round(size * 0.5)} tone="onPrimary" />
    </View>
  );
}

/** "Charge.pk" with the ".pk" in the action colour. */
export function Wordmark({ variant = 'display' }: { variant?: TextVariant }) {
  return (
    <Text variant={variant} accessibilityRole="header" accessibilityLabel="Charge.pk">
      Charge
      <Text variant={variant} tone="primary">
        .pk
      </Text>
    </Text>
  );
}
