import { Booking, BookingStatus } from '@/types';

export interface CancelBookingResult {
  booking: Booking;
  refundPaisa: number;
  refundPercent: number;
  refundNotice: string;
}

export interface IBookingRepository {
  getBookings(userId: string, role: 'driver' | 'host'): Promise<Booking[]>;
  getBookingById(id: string): Promise<Booking | null>;
  createBooking(booking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>): Promise<Booking>;
  updateBookingStatus(
    id: string,
    status: BookingStatus,
    extra?: { cancelReason?: string; gateCode?: string; exactAddress?: string }
  ): Promise<Booking>;
  cancelBooking(id: string, reason: string): Promise<CancelBookingResult>;
  addReview(bookingId: string, rating: number, comment: string): Promise<Booking>;
}
