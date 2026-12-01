import React from 'react';
import { View } from 'react-native';
import { AppHeader, type AppHeaderProps } from '@/components/AppHeader';
import { useBookings } from '@/hooks/useBookings';
import { useTheme } from '@/ui';

/**
 * AppHeader for host tabs, kept in the same centred column as the screen content so the
 * brand lines up with the cards on tablets and desktop web. The bell shows a dot while
 * booking requests are waiting for an answer.
 */
export function HostHeader(props: Omit<AppHeaderProps, 'unreadCount'>) {
  const t = useTheme();
  const { data: bookings = [] } = useBookings();
  const pending = bookings.filter((b) => b.status === 'pending').length;
  return (
    <View style={{ width: '100%', maxWidth: t.layout.maxContentWidth, alignSelf: 'center' }}>
      <AppHeader {...props} unreadCount={pending} />
    </View>
  );
}
