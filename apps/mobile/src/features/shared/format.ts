/** "+923009876543" or "+92 300 9876543" -> "+92 300 9876543". Anything else is returned unchanged. */
export function formatPhone(phone?: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('92') && digits.length === 12) return `+92 ${digits.slice(2, 5)} ${digits.slice(5)}`;
  return phone;
}

/**
 * Sentence case for Latin strings from the locale files, which use Title Case ("Push Notifications"
 * -> "Push notifications"). Words with capitals after the first letter (SMS, EV, WhatsApp) are kept.
 * Urdu text has no case and passes through unchanged.
 */
export function sentenceCase(text: string): string {
  return text
    .split(' ')
    .map((word, i) => (i === 0 || /[A-Z]/.test(word.slice(1)) ? word : word.toLowerCase()))
    .join(' ');
}
