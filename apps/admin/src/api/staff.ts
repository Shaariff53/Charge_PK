import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdminDisputeDto,
  AdminListingReportDto,
  AdminPayoutDto,
  AdminSummaryDto,
  AdminSupportRequestDto,
  AdminUserDto,
  CaseDecisionBody,
  ChargerStatus,
  CorrectReadingsBody,
  HostChargerDto,
  PayoutDecisionBody,
  PayoutDestinationDto,
  ReviewChargerBody,
  UserStatusBody,
} from '@charge-pk/shared';
import { api } from './client';

/** A listing as staff see it: everything the host entered, plus how to reach them. */
export type StaffListing = HostChargerDto & { hostContact: { name: string; phone: string } };
export type CaseFilter = 'open' | 'submitted' | 'under_review' | 'resolved' | 'rejected';
export type PayoutFilter = 'open' | 'requested' | 'processing' | 'paid' | 'rejected';

const keys = {
  summary: ['summary'] as const,
  listings: (status: ChargerStatus) => ['listings', status] as const,
  listing: (id: string) => ['listing', id] as const,
  disputes: (status: CaseFilter) => ['disputes', status] as const,
  reports: (status: CaseFilter) => ['reports', status] as const,
  support: (status: CaseFilter) => ['support', status] as const,
  payouts: (status: PayoutFilter) => ['payouts', status] as const,
  users: (q: string) => ['users', q] as const,
  user: (id: string) => ['user', id] as const,
};

export const useSummary = () => useQuery({ queryKey: keys.summary, queryFn: () => api<AdminSummaryDto>('GET', '/admin/summary'), refetchInterval: 60_000 });

/* ---------- Listings ---------- */

export const useListings = (status: ChargerStatus) =>
  useQuery({ queryKey: keys.listings(status), queryFn: () => api<{ chargers: StaffListing[]; nextOffset: number | null }>('GET', `/admin/chargers?status=${status}&limit=100`) });

export const useListing = (id: string | null) =>
  useQuery({ queryKey: keys.listing(id ?? ''), queryFn: () => api<StaffListing>('GET', `/admin/chargers/${id}`), enabled: !!id });

type ListingAction = { id: string } & ({ kind: 'review'; body: ReviewChargerBody } | { kind: 'suspend'; reason: string } | { kind: 'reinstate' });

export function useListingAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: ListingAction) =>
      a.kind === 'review'
        ? api<StaffListing>('POST', `/admin/chargers/${a.id}/review`, a.body)
        : a.kind === 'suspend'
          ? api<StaffListing>('POST', `/admin/chargers/${a.id}/suspend`, { reason: a.reason })
          : api<StaffListing>('POST', `/admin/chargers/${a.id}/reinstate`),
    onSuccess: (listing) => {
      qc.setQueryData(keys.listing(listing.id), listing);
      void qc.invalidateQueries({ queryKey: ['listings'] });
      void qc.invalidateQueries({ queryKey: keys.summary });
    },
  });
}

/* ---------- Cases ---------- */

export const useDisputes = (status: CaseFilter) =>
  useQuery({ queryKey: keys.disputes(status), queryFn: async () => (await api<{ disputes: AdminDisputeDto[] }>('GET', `/admin/disputes?status=${status}&limit=100`)).disputes });
export const useReports = (status: CaseFilter) =>
  useQuery({ queryKey: keys.reports(status), queryFn: async () => (await api<{ reports: AdminListingReportDto[] }>('GET', `/admin/listing-reports?status=${status}&limit=100`)).reports });
export const useSupport = (status: CaseFilter) =>
  useQuery({ queryKey: keys.support(status), queryFn: async () => (await api<{ requests: AdminSupportRequestDto[] }>('GET', `/admin/support-requests?status=${status}&limit=100`)).requests });

const CASE_PATHS = { disputes: '/admin/disputes', reports: '/admin/listing-reports', support: '/admin/support-requests' } as const;

export function useDecideCase(kind: keyof typeof CASE_PATHS) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CaseDecisionBody }) => api<unknown>('POST', `${CASE_PATHS[kind]}/${id}`, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [kind] });
      void qc.invalidateQueries({ queryKey: keys.summary });
    },
  });
}

/** Admins: confirm or correct a finished session's meter readings. The server works out the bill again and tells both sides. */
export function useCorrectReadings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, body }: { bookingId: string; body: CorrectReadingsBody }) =>
      api<{ bookingId: string; energyKwh: number; totalPaisa: number; hostPaisa: number }>('POST', `/admin/bookings/${bookingId}/readings`, body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['disputes'] }),
  });
}

/* ---------- Payouts ---------- */

export const usePayouts = (status: PayoutFilter) =>
  useQuery({ queryKey: keys.payouts(status), queryFn: async () => (await api<{ payouts: AdminPayoutDto[] }>('GET', `/admin/payouts?status=${status}&limit=100`)).payouts });

/** Not cached anywhere: fetched on request, every view is audited on the server. */
export const fetchPayoutDestination = (id: string) => api<PayoutDestinationDto>('GET', `/admin/payouts/${id}/destination`);

export function useDecidePayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: PayoutDecisionBody }) => api<AdminPayoutDto>('POST', `/admin/payouts/${id}`, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['payouts'] });
      void qc.invalidateQueries({ queryKey: keys.summary });
    },
  });
}

/* ---------- Accounts ---------- */

export const useUserSearch = (q: string) =>
  useQuery({ queryKey: keys.users(q), queryFn: async () => (await api<{ users: AdminUserDto[] }>('GET', `/admin/users?q=${encodeURIComponent(q)}`)).users, enabled: q.trim().length >= 2 });

export const useUser = (id: string | null) => useQuery({ queryKey: keys.user(id ?? ''), queryFn: () => api<AdminUserDto>('GET', `/admin/users/${id}`), enabled: !!id });

export function useSetUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UserStatusBody }) => api<AdminUserDto>('POST', `/admin/users/${id}/status`, body),
    onSuccess: (_u, { id }) => {
      void qc.invalidateQueries({ queryKey: keys.user(id) });
      void qc.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, confirmPhone, supportRequestId }: { id: string; confirmPhone: string; supportRequestId?: string }) =>
      api<{ deleted: true; cancelledBookings: number }>('POST', `/admin/users/${id}/delete`, { confirmPhone, ...(supportRequestId ? { supportRequestId } : {}) }),
    onSuccess: (_r, { id }) => {
      void qc.invalidateQueries({ queryKey: keys.user(id) });
      void qc.invalidateQueries({ queryKey: ['users'] });
      void qc.invalidateQueries({ queryKey: ['support'] });
      void qc.invalidateQueries({ queryKey: keys.summary });
    },
  });
}
