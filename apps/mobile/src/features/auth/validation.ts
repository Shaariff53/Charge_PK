/** Field checks for sign-in and onboarding. Each returns an error message, or null when the value is fine. */

export function nameError(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Enter your name.';
  if (trimmed.length < 2) return 'Your name needs at least 2 letters.';
  return null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailError(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return null; // optional
  return EMAIL.test(trimmed) ? null : 'Enter an email like name@example.com, or leave it blank.';
}

/**
 * The phone validator labels networks with a decorative symbol (e.g. "Zong 4G" plus an antenna glyph).
 * Keep only letters, digits and plain punctuation so no emoji reaches the screen.
 */
export function cleanOperatorName(operator: string | undefined): string | null {
  if (!operator) return null;
  const cleaned = operator.replace(/[^\p{L}\p{N}\s/&().-]/gu, '').replace(/\s+/g, ' ').trim();
  return cleaned || null;
}

/** +923001234567 -> +92 300 1234567 */
export function formatPhone(e164: string): string {
  const m = /^\+92(\d{3})(\d{7})$/.exec(e164);
  return m ? `+92 ${m[1]} ${m[2]}` : e164;
}
