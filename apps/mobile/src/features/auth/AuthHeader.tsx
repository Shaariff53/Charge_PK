import React from 'react';
import { View } from 'react-native';
import { Icon, Stack, Text, badgeColors, useTheme, type BadgeTone, type IconName } from '@/ui';

export interface AuthHeaderProps {
  title: string;
  subtitle?: string;
  /** Icon in a tinted tile above the title. */
  icon?: IconName;
  iconTone?: BadgeTone;
  /** Extra content under the subtitle (e.g. the phone number on the code screen). */
  children?: React.ReactNode;
}

/** Title block at the top of each sign-in and onboarding step. */
export function AuthHeader({ title, subtitle, icon, iconTone = 'primary', children }: AuthHeaderProps) {
  const t = useTheme();
  const { bg, fg } = badgeColors(t, iconTone);
  return (
    <Stack gap="lg">
      {icon ? (
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: t.radius.lg,
            backgroundColor: bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={icon} size="lg" color={fg} />
        </View>
      ) : null}
      <Stack gap="sm">
        <Text variant="title1" accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="body" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
        {children}
      </Stack>
    </Stack>
  );
}
