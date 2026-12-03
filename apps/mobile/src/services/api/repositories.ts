import type {
  AvailabilityDto,
  BookingDto,
  ChargerDetailDto,
  CreateChargerBody,
  DisputeBody,
  ListingReportBody,
  SupportRequestBody,
  SupportRequestDto,
  DisputeDto,
  EarningsDto,
  HostChargerDto,
  MessageDto,
  NotificationDto,
  PayoutAccountBody,
  PayoutAccountDto,
  QuoteDto,
  SearchChargersResponse,
  UpdateChargerBody,
  VehicleBody,
  VehicleDto,
} from '@charge-pk/shared';
import { useAppStore } from '@/store/appStore';
import type { Booking, ChargingSession, ChatMessage, DisputeReport, EVVehicle, HostCharger } from '@/types';
import type { BookingSlot, CancelBookingResult, IBookingRepository } from '../interfaces/BookingRepository';
import type { ChargerFilter, IChargerRepository } from '../interfaces/ChargerRepository';
import type { IChatRepository } from '../interfaces/ChatRepository';
import type { IDisputeRepository } from '../interfaces/DisputeRepository';
import type { INotificationRepository } from '../interfaces/NotificationRepository';
import type { IPayoutRepository } from '../interfaces/PayoutRepository';
import type { ISessionRepository } from '../interfaces/SessionRepository';
import type { IVehicleRepository } from '../interfaces/VehicleRepository';
import { ApiRequestError, apiRequest } from './httpClient';
import { connectorCode, toBooking, toChatMessage, toDispute, toHostCharger, toSession, toVehicle } from './mappers';

/**
 * The app's data, from the Charge.pk API. The server decides who may see and change what;
 * these classes only translate between the API and the app's types.
 */

const viewerId = () => useAppStore.getState().user?.id ?? '';

/** null for a 404 (the record does not exist or is not the caller's), otherwise rethrows. */
async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 404) return null;
    throw err;
  }
}

const qs = (params: Record<string, string | number | boolean | undefined>) =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');

export class ApiChargerRepository implements IChargerRepository {
  async getChargers(f: ChargerFilter = {}): Promise<HostCharger[]> {
    const base = {
      lat: f.near?.lat,
      lng: f.near?.lng,
      radiusKm: f.near ? (f.near.radiusKm ?? 500) : undefined,
      city: f.city && f.city !== 'all' && f.city !== 'All' ? f.city : undefined,
      connector: f.connectorType ? connectorCode(f.connectorType) : undefined,
      minPowerKw: f.minPowerKw,
      maxEnergyPerKwhPaisa: f.maxPricePaisa,
      solar: f.isSolar || undefined,
      availableOnly: f.availableOnly || undefined,
      q: f.search?.trim() || undefined,
      limit: 50,
    };
    // Up to 200 results, page by page.
    const all: HostCharger[] = [];
    let offset: number | null = 0;
    while (offset !== null && all.length < 200) {
      const page: SearchChargersResponse = await apiRequest('GET', `/chargers?${qs({ ...base, offset })}`);
      all.push(...page.chargers.map(toHostCharger));
      offset = page.nextOffset;
    }
    return all;
  }

  async getChargerById(id: string): Promise<HostCharger | null> {
    const dto = await orNull(apiRequest<ChargerDetailDto>('GET', `/chargers/${id}`));
    return dto ? toHostCharger(dto) : null;
  }

  async getHostChargers(): Promise<HostCharger[]> {
    const res = await apiRequest<{ chargers: HostChargerDto[] }>('GET', '/host/chargers');
    return res.chargers.map(toHostCharger);
  }

  async getHostCharger(id: string): Promise<HostCharger | null> {
    const dto = await orNull(apiRequest<HostChargerDto>('GET', `/host/chargers/${id}`));
    return dto ? toHostCharger(dto) : null;
  }

  async createCharger(listing: CreateChargerBody): Promise<HostCharger> {
    return toHostCharger(await apiRequest<HostChargerDto>('POST', '/host/chargers', { body: listing }));
  }

  async updateCharger(id: string, updates: UpdateChargerBody): Promise<HostCharger> {
    return toHostCharger(await apiRequest<HostChargerDto>('PATCH', `/host/chargers/${id}`, { body: updates }));
  }

  async setPaused(id: string, paused: boolean): Promise<HostCharger> {
    return this.updateCharger(id, { paused });
  }

  async setDateBlocked(chargerId: string, date: string, blocked: boolean): Promise<string[]> {
    const res = await apiRequest<{ blockedDates: string[] }>(blocked ? 'PUT' : 'DELETE', `/host/chargers/${chargerId}/blocked-dates/${date}`);
    return res.blockedDates;
  }

  async resubmit(id: string): Promise<HostCharger> {
    return toHostCharger(await apiRequest<HostChargerDto>('POST', `/host/chargers/${id}/submit`));
  }

  async archive(id: string): Promise<void> {
    await apiRequest('DELETE', `/host/chargers/${id}`);
  }

  async replyToReview(reviewId: string, reply: string): Promise<void> {
    await apiRequest('POST', `/reviews/${reviewId}/reply`, { body: { reply } });
  }
}

export class ApiBookingRepository implements IBookingRepository {
  async getBookings(role: 'driver' | 'host'): Promise<Booking[]> {
    const res = await apiRequest<{ bookings: BookingDto[] }>('GET', `/bookings?role=${role}`);
    return res.bookings.map(toBooking);
  }

  async getBookingById(id: string): Promise<Booking | null> {
    const dto = await orNull(apiRequest<BookingDto>('GET', `/bookings/${id}`));
    return dto ? toBooking(dto) : null;
  }

  getAvailability(chargerId: string, fromDate: string, days: number): Promise<AvailabilityDto> {
    return apiRequest<AvailabilityDto>('GET', `/chargers/${chargerId}/availability?from=${fromDate}&days=${days}`);
  }

  quote(slot: BookingSlot): Promise<QuoteDto> {
    return apiRequest<QuoteDto>('POST', '/bookings/quote', { body: slot });
  }

  async createBooking(slot: BookingSlot & { paymentMethod: Booking['paymentMethod'] }): Promise<Booking> {
    return toBooking(await apiRequest<BookingDto>('POST', '/bookings', { body: slot }));
  }

  async approve(id: string): Promise<Booking> {
    return toBooking(await apiRequest<BookingDto>('POST', `/bookings/${id}/approve`));
  }

  async reject(id: string, reason?: string): Promise<Booking> {
    return toBooking(await apiRequest<BookingDto>('POST', `/bookings/${id}/reject`, { body: reason ? { reason } : {} }));
  }

  async cancelBooking(id: string, reason: string): Promise<CancelBookingResult> {
    const res = await apiRequest<{ booking: BookingDto; refundPercent: number }>('POST', `/bookings/${id}/cancel`, { body: { reason } });
    const booking = toBooking(res.booking);
    return {
      booking,
      refundPaisa: booking.refundPaisa ?? 0,
      refundPercent: res.refundPercent,
      // Online payments are not live yet, so no money was taken and none moves.
      refundNotice: 'Booking cancelled. No payment was taken for it.',
    };
  }

  async addReview(bookingId: string, rating: number, comment: string): Promise<Booking> {
    return toBooking(await apiRequest<BookingDto>('POST', `/bookings/${bookingId}/review`, { body: { rating, comment } }));
  }

  async confirmReadings(bookingId: string): Promise<Booking> {
    return toBooking(await apiRequest<BookingDto>('POST', `/bookings/${bookingId}/confirm-readings`));
  }
}

export class ApiSessionRepository implements ISessionRepository {
  async getActiveSession(): Promise<ChargingSession | null> {
    const res = await apiRequest<{ booking: BookingDto | null }>('GET', '/sessions/active');
    return res.booking ? toSession(res.booking) : null;
  }

  async startSession(bookingId: string, meterKwh: number): Promise<Booking> {
    return toBooking(await apiRequest<BookingDto>('POST', `/bookings/${bookingId}/start`, { body: { meterKwh } }));
  }

  async finishSession(bookingId: string, meterKwh: number): Promise<Booking> {
    return toBooking(await apiRequest<BookingDto>('POST', `/bookings/${bookingId}/finish`, { body: { meterKwh } }));
  }
}

export class ApiVehicleRepository implements IVehicleRepository {
  async getVehicles(): Promise<EVVehicle[]> {
    const res = await apiRequest<{ vehicles: VehicleDto[] }>('GET', '/vehicles');
    return res.vehicles.map((v) => toVehicle(v, viewerId()));
  }

  async addVehicle(vehicle: VehicleBody): Promise<EVVehicle> {
    return toVehicle(await apiRequest<VehicleDto>('POST', '/vehicles', { body: vehicle }), viewerId());
  }

  async updateVehicle(id: string, updates: Partial<VehicleBody>): Promise<EVVehicle> {
    return toVehicle(await apiRequest<VehicleDto>('PATCH', `/vehicles/${id}`, { body: updates }), viewerId());
  }

  async setDefaultVehicle(id: string): Promise<void> {
    await apiRequest('POST', `/vehicles/${id}/default`);
  }

  async deleteVehicle(id: string): Promise<void> {
    await apiRequest('DELETE', `/vehicles/${id}`);
  }
}

export class ApiChatRepository implements IChatRepository {
  async getMessages(bookingId: string): Promise<ChatMessage[]> {
    const res = await apiRequest<{ messages: MessageDto[] }>('GET', `/bookings/${bookingId}/messages`);
    return res.messages.map((m) => toChatMessage(m, viewerId()));
  }

  async sendMessage(bookingId: string, text: string): Promise<ChatMessage> {
    return toChatMessage(await apiRequest<MessageDto>('POST', `/bookings/${bookingId}/messages`, { body: { text } }), viewerId());
  }

  async markAsRead(bookingId: string): Promise<void> {
    await apiRequest('POST', `/bookings/${bookingId}/messages/read`);
  }
}

export class ApiDisputeRepository implements IDisputeRepository {
  async createDispute(report: DisputeBody): Promise<DisputeReport> {
    return toDispute(await apiRequest<DisputeDto>('POST', '/disputes', { body: report }), viewerId());
  }

  async getDisputes(): Promise<DisputeReport[]> {
    const res = await apiRequest<{ disputes: DisputeDto[] }>('GET', '/disputes');
    return res.disputes.map((d) => toDispute(d, viewerId()));
  }

  async reportListing(chargerId: string, report: ListingReportBody): Promise<void> {
    await apiRequest('POST', `/chargers/${chargerId}/report`, { body: report });
  }

  contactSupport(request: SupportRequestBody): Promise<SupportRequestDto> {
    return apiRequest<SupportRequestDto>('POST', '/support/requests', { body: request });
  }
}

export class ApiPayoutRepository implements IPayoutRepository {
  getEarnings(): Promise<EarningsDto> {
    return apiRequest<EarningsDto>('GET', '/host/earnings');
  }

  updatePayoutAccount(account: PayoutAccountBody): Promise<PayoutAccountDto> {
    return apiRequest<PayoutAccountDto>('PUT', '/host/payout-account', { body: account });
  }

  requestPayout(amountPaisa: number): Promise<EarningsDto> {
    return apiRequest<EarningsDto>('POST', '/host/payouts', { body: { amountPaisa } });
  }
}

export class ApiNotificationRepository implements INotificationRepository {
  list(): Promise<{ notifications: NotificationDto[]; unread: number }> {
    return apiRequest('GET', '/notifications');
  }

  async markRead(ids?: string[]): Promise<void> {
    await apiRequest('POST', '/notifications/read', { body: ids ? { ids } : {} });
  }
}
