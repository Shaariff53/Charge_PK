import React, { useMemo, useState } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { BookingCard, BookingCardSkeleton } from '@/features/driver/BookingCard';
import { BOOKING_TAB_STATUSES, type BookingTab } from '@/features/driver/bookingUtils';
import { Booking } from '@/types';
import { EmptyState, ErrorState, Screen, SegmentedControl, Stack } from '@/ui';
import { AppHaptics } from '@/utils/haptics';

interface BookingsScreenProps {
  bookings: Booking[];
  onStartSessionFromBooking: (booking: Booking) => void;
  /** Booking id whose session is being started, to show a spinner on its button. */
  startingBookingId?: string | null;
  onSelectBooking: (bookingId: string) => void;
  onNewBookingClick: () => void;
  onOpenLiveSession: () => void;
  /** Booking that is charging right now, if any. */
  liveBookingId?: string | null;
  isLoading?: boolean;
  isError?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const EMPTY: Record<BookingTab, { title: string; message: string; icon: 'calendar-outline' | 'time-outline' | 'close-circle-outline' }> = {
  upcoming: {
    icon: 'calendar-outline',
    title: 'No upcoming bookings',
    message: 'Find a charger near you, pick a time and the host will confirm your slot.',
  },
  past: {
    icon: 'time-outline',
    title: 'No past charging sessions',
    message: 'When you finish charging, your sessions and receipts show up here.',
  },
  cancelled: {
    icon: 'close-circle-outline',
    title: 'Nothing cancelled',
    message: 'Bookings you cancel, or that a host declines, show up here with their refunds.',
  },
};

/** Sort upcoming soonest first (charging now on top); past and cancelled newest first. */
function sortFor(tab: BookingTab, list: Booking[]): Booking[] {
  const rank: Record<string, number> = { active: 0, approved: 1, pending: 2 };
  const copy = [...list];
  if (tab === 'upcoming') return copy.sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3) || a.createdAt.localeCompare(b.createdAt));
  return copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export const BookingsScreen: React.FC<BookingsScreenProps> = ({
  bookings,
  onStartSessionFromBooking,
  startingBookingId,
  onSelectBooking,
  onNewBookingClick,
  onOpenLiveSession,
  liveBookingId,
  isLoading = false,
  isError = false,
  onRefresh,
  isRefreshing = false,
}) => {
  const [tab, setTab] = useState<BookingTab>('upcoming');

  const counts = useMemo(() => {
    const c: Record<BookingTab, number> = { upcoming: 0, past: 0, cancelled: 0 };
    (Object.keys(BOOKING_TAB_STATUSES) as BookingTab[]).forEach((k) => {
      c[k] = bookings.filter((b) => BOOKING_TAB_STATUSES[k].includes(b.status)).length;
    });
    return c;
  }, [bookings]);

  const visible = useMemo(
    () => sortFor(tab, bookings.filter((b) => BOOKING_TAB_STATUSES[tab].includes(b.status))),
    [bookings, tab]
  );

  const label = (name: string, n: number) => (n > 0 ? `${name} (${n})` : name);
  const empty = EMPTY[tab];

  let content: React.ReactNode;
  if (isLoading && bookings.length === 0) {
    content = (
      <Stack gap="md">
        <BookingCardSkeleton />
        <BookingCardSkeleton />
        <BookingCardSkeleton />
      </Stack>
    );
  } else if (isError && bookings.length === 0) {
    content = <ErrorState message="We could not load your bookings. Check your connection and try again." onAction={onRefresh} />;
  } else if (visible.length === 0) {
    content = (
      <EmptyState
        icon={empty.icon}
        title={empty.title}
        message={empty.message}
        actionLabel="Find a charger"
        onAction={onNewBookingClick}
      />
    );
  } else {
    content = (
      <Stack gap="md">
        {visible.map((b) => (
          <BookingCard
            key={b.id}
            booking={b.id === liveBookingId && b.status === 'approved' ? { ...b, status: 'active' } : b}
            onPress={() => onSelectBooking(b.id)}
            action={
              b.status === 'active' || b.id === liveBookingId
                ? { label: 'View live session', icon: 'pulse-outline', onPress: onOpenLiveSession }
                : b.status === 'approved'
                ? {
                    label: 'Start charging',
                    icon: 'flash-outline',
                    loading: startingBookingId === b.id,
                    onPress: () => onStartSessionFromBooking(b),
                  }
                  : undefined
            }
          />
        ))}
      </Stack>
    );
  }

  return (
    <Screen header={<AppHeader title="Bookings" />} refreshing={isRefreshing} onRefresh={onRefresh}>
      <Stack gap="lg">
        <SegmentedControl
          accessibilityLabel="Show bookings"
          options={[
            { label: label('Upcoming', counts.upcoming), value: 'upcoming' },
            { label: 'Past', value: 'past' },
            { label: 'Cancelled', value: 'cancelled' },
          ]}
          value={tab}
          onChange={(v) => {
            AppHaptics.selection();
            setTab(v);
          }}
        />
        {content}
      </Stack>
    </Screen>
  );
};
