import React from 'react';
import { View } from 'react-native';
import { Icon, Text, useTheme, type IconName } from '@/ui';

export interface InlineMessageProps {
  message: string;
  tone?: 'danger' | 'success' | 'neutral';
  icon?: IconName;
  align?: 'start' | 'center';
}

const ICONS: Record<NonNullable<InlineMessageProps['tone']>, IconName> = {
  danger: 'alert-circle',
  success: 'checkmark-circle',
  neutral: 'information-circle-outline',
};

/** A one-line status next to the thing it is about (form-level errors, "code sent"). Announced to screen readers. */
export function InlineMessage({ message, tone = 'danger', icon, align = 'start' }: InlineMessageProps) {
  const t = useTheme();
  const textTone = tone === 'neutral' ? 'secondary' : tone;
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        gap: t.space.sm,
      }}
    >
      <View style={{ paddingTop: 1 }}>
        <Icon name={icon ?? ICONS[tone]} size="md" tone={textTone} />
      </View>
      <Text variant="subhead" tone={textTone} style={{ flexShrink: 1 }} align={align === 'center' ? 'center' : undefined}>
        {message}
      </Text>
    </View>
  );
}
