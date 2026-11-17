import { Booking, BookingStatus } from '@/types';

export interface IBookingRepository {
  getBookings(userId: string, role: 'driver' | 'host'): Promise<Booking[]>;
  getBookingById(id: string): Promise<Booking | null>;
  createBooking(booking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>): Promise<Booking>;
  updateBookingStatus(id: string, status: BookingStatus): Promise<Booking>;
}
