import { useCallback } from 'react';
import { Linking } from 'react-native';
import { CONTACT, isLiveContactEnabled } from '@/config/contact';
import { useToast } from '@/ui';
import { AppHaptics } from '@/utils/haptics';

export interface EmailDraft {
  subject?: string;
  body?: string;
}

/** Opens the support channels from config/contact.ts, with a toast when a channel is unavailable. */
export function useContactActions() {
  const toast = useToast();

  const open = useCallback(
    async (url: string, failMessage: string) => {
      AppHaptics.impactLight();
      try {
        await Linking.openURL(url);
      } catch {
        toast({ message: failMessage, tone: 'danger' });
      }
    },
    [toast]
  );

  const notLiveYet = useCallback(
    (channel: string) =>
      toast({
        message: `Our ${channel} is launching soon. Please email ${CONTACT.supportEmail} for now.`,
        tone: 'warning',
        duration: 4500,
      }),
    [toast]
  );

  const call = useCallback(() => {
    if (!isLiveContactEnabled()) return notLiveYet('phone line');
    return open(`tel:${CONTACT.helplinePhone}`, 'Calling is not available on this device.');
  }, [notLiveYet, open]);

  const whatsapp = useCallback(
    (message = 'Assalam-o-Alaikum Charge.pk team, I need help with my account.') => {
      if (!isLiveContactEnabled()) return notLiveYet('WhatsApp desk');
      return open(`https://wa.me/${CONTACT.whatsappInternational}?text=${encodeURIComponent(message)}`, 'Could not open WhatsApp.');
    },
    [notLiveYet, open]
  );

  const email = useCallback(
    (draft: EmailDraft = {}) => {
      const params = [
        draft.subject ? `subject=${encodeURIComponent(draft.subject)}` : '',
        draft.body ? `body=${encodeURIComponent(draft.body)}` : '',
      ]
        .filter(Boolean)
        .join('&');
      return open(`mailto:${CONTACT.supportEmail}${params ? `?${params}` : ''}`, `No email app found. Write to ${CONTACT.supportEmail}.`);
    },
    [open]
  );

  return { call, whatsapp, email };
}
