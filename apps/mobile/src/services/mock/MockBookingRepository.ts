import { Booking, BookingStatus } from '@/types';
import { IBookingRepository, CancelBookingResult } from '../interfaces/BookingRepository';
import { INITIAL_BOOKINGS } from '@/data/mockData';

export class MockBookingRepository implements IBookingRepository {
  private bookings: Booking[] = [
    {
      id: 'bk-host-req-1',
      chargerId: 'charger-1',
      chargerName: 'DHA Phase 5 Solar Hub',
      hostId: 'host-101',
      hostName: 'Hamza Khan',
      address: 'Sector C, Street 14, DHA Phase 5, Lahore',
      driverId: 'usr-driver-2',
      vehicleId: 'veh-driver-2',
      vehicleName: 'Changan Deepal S07 (ICT-24-4180)',
      date: 'Today',
      startTime: '20:00',
      endTime: '22:30',
      durationHours: 2.5,
      estimatedKwh: 45,
      ratePerKwhPaisa: 6500,
      chargerFeePaisa: 257400, // Net to host (88%)
      platformFeePaisa: 35100, // Platform 12%
      totalCostPaisa: 292500, // Gross ₨ 2,925
      status: 'pending',
      paymentMethod: 'raast',
      isRecurring: false,
      createdAt: '2026-11-17T18:15:00.000Z',
      updatedAt: '2026-11-17T18:15:00.000Z',
    },
    {
      id: 'bk-host-req-2',
      chargerId: 'charger-1',
      chargerName: 'DHA Phase 5 Solar Hub',
      hostId: 'host-101',
      hostName: 'Hamza Khan',
      address: 'Sector C, Street 14, DHA Phase 5, Lahore',
      driverId: 'usr-driver-3',
      vehicleId: 'veh-driver-3',
      vehicleName: 'MG 4 EV Excite (LHR-23-1088)',
      date: 'Tomorrow',
      startTime: '09:00',
      endTime: '11:00',
      durationHours: 2,
      estimatedKwh: 30,
      ratePerKwhPaisa: 6500,
      chargerFeePaisa: 171600, // Net to host (88%)
      platformFeePaisa: 23400, // Platform 12%
      totalCostPaisa: 195000, // Gross ₨ 1,950
      status: 'pending',
      paymentMethod: 'jazzcash',
      isRecurring: false,
      createdAt: '2026-11-17T17:45:00.000Z',
      updatedAt: '2026-11-17T17:45:00.000Z',
    },
    {
      id: 'bk-101',
      chargerId: 'charger-1',
      chargerName: 'DHA Phase 5 Solar Fast Hub',
      hostId: 'host-101',
      hostName: 'Tariq Malik',
      address: 'DHA Phase 5, Sector C, Lahore',
      exactAddress: 'House 24-B, Street 14, Sector C, DHA Phase 5, Lahore',
      gateCode: 'PK-8942',
      accessInstructions:
        'Tell security at Sector C gate you are visiting 24-B for EV charging. Driveway is shaded on left.',
      driverId: 'usr-901',
      vehicleId: 'veh-1',
      vehicleName: 'BYD Atto 3 (LEA-24-9102)',
      date: 'Today',
      startTime: '14:00',
      endTime: '16:00',
      durationHours: 2,
      estimatedKwh: 22,
      ratePerKwhPaisa: 6500, // Rs. 65.00
      chargerFeePaisa: 143000, // Rs. 1,430.00
      platformFeePaisa: 17160, // Rs. 171.60
      totalCostPaisa: 160160, // Rs. 1,601.60
      status: 'approved',
      paymentMethod: 'raast',
      isRecurring: false,
      createdAt: '2026-11-17T08:00:00.000Z',
      updatedAt: '2026-11-17T08:15:00.000Z',
    },
    {
      id: 'bk-102',
      chargerId: 'charger-m2-1',
      chargerName: 'Bhera North M-2 Green Station',
      hostId: 'host-102',
      hostName: 'Motorway Police EV Hub',
      address: 'Bhera Rest Area Northbound, M-2 Motorway',
      exactAddress: undefined,
      gateCode: undefined,
      accessInstructions: undefined,
      driverId: 'usr-901',
      vehicleId: 'veh-1',
      vehicleName: 'BYD Atto 3 (LEA-24-9102)',
      date: 'Tomorrow',
      startTime: '10:00',
      endTime: '11:00',
      durationHours: 1,
      estimatedKwh: 50,
      ratePerKwhPaisa: 7500, // Rs. 75.00
      chargerFeePaisa: 375000,
      platformFeePaisa: 45000,
      totalCostPaisa: 420000,
      status: 'pending',
      paymentMethod: 'easypaisa',
      isRecurring: false,
      createdAt: '2026-11-17T11:00:00.000Z',
      updatedAt: '2026-11-17T11:00:00.000Z',
    },
    {
      id: 'bk-103',
      chargerId: 'charger-2',
      chargerName: 'Gulberg III Executive Charger',
      hostId: 'host-103',
      hostName: 'Zainab Siddiqui',
      address: 'Gulberg III, Near MM Alam Road, Lahore',
      exactAddress: '12-K, Main Gulberg, Lahore',
      driverId: 'usr-901',
      vehicleId: 'veh-1',
      vehicleName: 'BYD Atto 3 (LEA-24-9102)',
      date: 'Yesterday',
      startTime: '18:00',
      endTime: '19:30',
      durationHours: 1.5,
      estimatedKwh: 16.5,
      ratePerKwhPaisa: 5800,
      chargerFeePaisa: 95700,
      platformFeePaisa: 11484,
      totalCostPaisa: 107184,
      status: 'completed',
      paymentMethod: 'jazzcash',
      isRecurring: false,
      rating: 5,
      review: 'Super smooth charging! Solar power and great chai while waiting.',
      createdAt: '2026-11-16T15:00:00.000Z',
      updatedAt: '2026-11-16T19:35:00.000Z',
    },
    {
      id: 'bk-104',
      chargerId: 'charger-1',
      chargerName: 'DHA Phase 5 Solar Fast Hub',
      hostId: 'host-101',
      hostName: 'Tariq Malik',
      address: 'DHA Phase 5, Sector C, Lahore',
      driverId: 'usr-901',
      vehicleId: 'veh-1',
      vehicleName: 'BYD Atto 3 (LEA-24-9102)',
      date: '2026-11-10',
      startTime: '15:00',
      endTime: '16:00',
      durationHours: 1,
      estimatedKwh: 11,
      ratePerKwhPaisa: 6500,
      chargerFeePaisa: 71500,
      platformFeePaisa: 8580,
      totalCostPaisa: 80080,
      refundPaisa: 80080,
      cancelReason: 'Plan changed, travel rescheduled',
      status: 'cancelled',
      paymentMethod: 'card',
      isRecurring: false,
      createdAt: '2026-11-10T12:00:00.000Z',
      updatedAt: '2026-11-10T13:30:00.000Z',
    },
    {
      id: 'bk-105',
      chargerId: 'charger-3',
      chargerName: 'Bahria Town Sector C Bay',
      hostId: 'host-104',
      hostName: 'Bilal Ahmed',
      address: 'Bahria Town, Sector C, Lahore',
      driverId: 'usr-901',
      vehicleId: 'veh-1',
      vehicleName: 'BYD Atto 3 (LEA-24-9102)',
      date: '2026-11-05',
      startTime: '12:00',
      endTime: '13:00',
      durationHours: 1,
      estimatedKwh: 7.4,
      ratePerKwhPaisa: 6000,
      chargerFeePaisa: 44400,
      platformFeePaisa: 5328,
      totalCostPaisa: 49728,
      cancelReason: 'Host power cut without backup generator',
      status: 'rejected',
      paymentMethod: 'raast',
      isRecurring: false,
      createdAt: '2026-11-05T09:00:00.000Z',
      updatedAt: '2026-11-05T10:00:00.000Z',
    },
    {
      id: 'bk-106',
      chargerId: 'charger-1',
      chargerName: 'DHA Phase 5 Solar Fast Hub',
      hostId: 'host-101',
      hostName: 'Tariq Malik',
      address: 'DHA Phase 5, Sector C, Lahore',
      driverId: 'usr-901',
      vehicleId: 'veh-1',
      vehicleName: 'BYD Atto 3 (LEA-24-9102)',
      date: '2026-10-28',
      startTime: '16:00',
      endTime: '17:00',
      durationHours: 1,
      estimatedKwh: 11,
      ratePerKwhPaisa: 6500,
      totalCostPaisa: 80080,
      status: 'no_show',
      paymentMethod: 'card',
      isRecurring: false,
      createdAt: '2026-10-28T14:00:00.000Z',
      updatedAt: '2026-10-28T17:30:00.000Z',
    },
  ];

  async getBookings(userId: string, role: 'driver' | 'host'): Promise<Booking[]> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (role === 'host') {
      return this.bookings.filter((b) => b.hostId === userId || b.hostId === 'host-101');
    }
    return this.bookings.filter((b) => b.driverId === userId || b.driverId === 'usr-901');
  }

  async getBookingById(id: string): Promise<Booking | null> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const found = this.bookings.find((b) => b.id === id);
    return found || null;
  }

  async createBooking(booking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>): Promise<Booking> {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const now = new Date().toISOString();
    const isApproved = booking.status === 'approved';
    const newBooking: Booking = {
      ...booking,
      id: `bk-${Date.now()}`,
      gateCode: isApproved
        ? (booking.gateCode || `PK-${Math.floor(1000 + Math.random() * 9000)}`)
        : undefined,
      exactAddress: isApproved ? booking.exactAddress : undefined,
      createdAt: now,
      updatedAt: now,
    };
    this.bookings.unshift(newBooking);
    return newBooking;
  }

  async updateBookingStatus(
    id: string,
    status: BookingStatus,
    extra?: { cancelReason?: string; gateCode?: string; exactAddress?: string }
  ): Promise<Booking> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const index = this.bookings.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new Error(`Booking ${id} not found`);
    }

    let gateCode = extra?.gateCode || this.bookings[index].gateCode;
    let exactAddress = extra?.exactAddress || this.bookings[index].exactAddress;
    let accessInstructions = this.bookings[index].accessInstructions;

    if (status === 'approved') {
      if (!gateCode) {
        gateCode = `PK-${Math.floor(1000 + Math.random() * 9000)}`;
      }
      if (!exactAddress) {
        exactAddress = `House 42-B, Street 14, ${this.bookings[index].address}`;
      }
      if (!accessInstructions) {
        accessInstructions = 'Drive in to designated charging bay. Host will be present on-site.';
      }
    }

    const updated: Booking = {
      ...this.bookings[index],
      status,
      cancelReason: extra?.cancelReason || this.bookings[index].cancelReason,
      gateCode,
      exactAddress,
      accessInstructions,
      updatedAt: new Date().toISOString(),
    };
    this.bookings[index] = updated;
    return updated;
  }

  async cancelBooking(id: string, reason: string): Promise<CancelBookingResult> {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const booking = await this.getBookingById(id);
    if (!booking) {
      throw new Error(`Booking ${id} not found`);
    }

    // Cancellation policy: Full refund > 2 hours, 50% refund within 2 hours
    const refundPercent = 100; // Simulated full or 50%
    const refundPaisa = Math.round((booking.totalCostPaisa * refundPercent) / 100);

    const updated = await this.updateBookingStatus(id, 'cancelled', {
      cancelReason: reason,
    });
    updated.refundPaisa = refundPaisa;

    return {
      booking: updated,
      refundPaisa,
      refundPercent,
      refundNotice: `Refund of ₨ ${(refundPaisa / 100).toFixed(2)} (${refundPercent}%) processed to your ${booking.paymentMethod.toUpperCase()} wallet.`,
    };
  }

  async addReview(bookingId: string, rating: number, comment: string): Promise<Booking> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const index = this.bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) throw new Error(`Booking ${bookingId} not found`);

    const updated: Booking = {
      ...this.bookings[index],
      rating,
      review: comment,
      status: 'completed',
      updatedAt: new Date().toISOString(),
    };
    this.bookings[index] = updated;
    return updated;
  }
}
