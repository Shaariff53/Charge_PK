import { Booking, BookingStatus } from '@/types';
import { IBookingRepository } from '../interfaces/BookingRepository';
import { INITIAL_BOOKINGS } from '@/data/mockData';

export class MockBookingRepository implements IBookingRepository {
  private bookings: Booking[] = [...INITIAL_BOOKINGS];

  async getBookings(userId: string, role: 'driver' | 'host'): Promise<Booking[]> {
    if (role === 'host') {
      return this.bookings.filter((b) => b.hostId === userId || b.hostId === 'host-101');
    }
    return this.bookings.filter((b) => b.driverId === userId || b.driverId === 'usr-901');
  }

  async getBookingById(id: string): Promise<Booking | null> {
    const found = this.bookings.find((b) => b.id === id);
    return found || null;
  }

  async createBooking(booking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>): Promise<Booking> {
    const now = new Date().toISOString();
    const newBooking: Booking = {
      ...booking,
      id: `bk-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.bookings.unshift(newBooking);
    return newBooking;
  }

  async updateBookingStatus(id: string, status: BookingStatus): Promise<Booking> {
    const index = this.bookings.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new Error(`Booking ${id} not found`);
    }
    const updated: Booking = {
      ...this.bookings[index],
      status,
      updatedAt: new Date().toISOString(),
    };
    this.bookings[index] = updated;
    return updated;
  }
}
