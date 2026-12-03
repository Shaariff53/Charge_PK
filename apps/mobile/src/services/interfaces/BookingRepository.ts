import type { AvailabilityDto, PaymentMethod, QuoteDto } from '@charge-pk/shared';
import type { Booking } from '@/types';

export interface BookingSlot {
  chargerId: string;
  vehicleId: string;
  /** ISO 8601, on the hour or half hour. */
  startAt: string;
  durationMinutes: number;
}

export interface CancelBookingResult {
  booking: Booking;
  refundPaisa: number;
  refundPercent: number;
  refundNotice: string;
}

export interface IBookingRepository {
  /** The signed-in user's bookings as a driver, or the bookings of their chargers as a host. */
  getBookings(role: 'driver' | 'host'): Promise<Booking[]>;
  getBookingById(id: string): Promise<Booking | null>;
  getAvailability(chargerId: string, fromDate: string, days: number): Promise<AvailabilityDto>;
  quote(slot: BookingSlot): Promise<QuoteDto>;
  createBooking(slot: BookingSlot & { paymentMethod: PaymentMethod }): Promise<Booking>;
  approve(id: string): Promise<Booking>;
  reject(id: string, reason?: string): Promise<Booking>;
  cancelBooking(id: string, reason: string): Promise<CancelBookingResult>;
  addReview(bookingId: string, rating: number, comment: string): Promise<Booking>;
  /** The person who did not enter the end reading confirms the meter readings. */
  confirmReadings(bookingId: string): Promise<Booking>;
}
