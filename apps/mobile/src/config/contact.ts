/**
 * Charge.pk Official Contact Configuration
 *
 * =========================================================================
 * ⚠️ TODO BEFORE LAUNCH:
 * Replace all placeholder contact details below with registered commercial
 * UAN helplines, official business WhatsApp API credentials, and verified
 * support inboxes prior to submitting to Apple App Store / Google Play.
 * =========================================================================
 */

import { ENV } from './env';

export interface ContactConfig {
  supportEmail: string;
  hostVerificationEmail: string;
  helplinePhone: string;
  helplineDisplay: string;
  whatsappNumber: string;
  whatsappInternational: string;
  operationsLocation: string;
  isPlaceholder: boolean;
}

export const CONTACT: ContactConfig = {
  // Placeholder contact inboxes
  supportEmail: 'support@charge.pk', // TODO(backend): Verify MX records for production support desk
  hostVerificationEmail: 'host-support@charge.pk', // TODO(backend): Verify host desk email provisioning

  // Placeholder UAN helpline
  helplinePhone: '042111242743',
  helplineDisplay: '042-111-CHARGE',

  // Placeholder WhatsApp support number
  whatsappNumber: '+92 300 9876543',
  whatsappInternational: '923009876543',

  // Operations Headquarters
  operationsLocation: 'Lahore EV Operations Desk, Pakistan',

  // Set to true while utilizing demo/placeholder contact coordinates
  isPlaceholder: true,
};

/**
 * Returns whether contact action buttons (Direct Call, WhatsApp) should be active.
 * In strict production builds with placeholder credentials, actions fail gracefully.
 */
export const isLiveContactEnabled = (): boolean => {
  if (ENV.APP_ENV === 'production' && CONTACT.isPlaceholder) {
    return false;
  }
  return true;
};
