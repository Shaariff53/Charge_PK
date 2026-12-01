import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@/ui';

export interface PageDotsProps {
  count: number;
  index: number;
}

/**
 * Page indicator for a short walkthrough. The current page is a longer pill, so it is not
 * shown by colour alone. Navigation happens with the buttons (and swipe), not the dots.
 */
export function PageDots({ count, index }: PageDotsProps) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Page ${index + 1} of ${count}`}
      style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: t.space.sm, minHeight: 24 }}
    >
      {Array.from({ length: count }, (_, i) => {
        const active = i === index;
        return (
          <View
            key={i}
            style={{
              width: active ? 28 : 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: active ? t.colors.primary : t.colors.borderStrong,
            }}
          />
        );
      })}
    </View>
  );
}
