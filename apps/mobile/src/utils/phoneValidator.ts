/**
 * Charge.pk Pakistani Mobile Number Validation & Normalization Utility
 *
 * Supported formats:
 * - Local standard: 03XX-XXXXXXX or 03XXXXXXXXX (11 digits)
 * - International standard: +923XXXXXXXXX or 923XXXXXXXXX or 00923XXXXXXXXX (12-14 chars)
 *
 * Major Pakistani cellular operators:
 * - 0300 to 0309, 0320 to 0329: Jazz (PMCL / Mobilink / Warid)
 * - 0310 to 0319: Zong (CMPak)
 * - 0330 to 0339: Ufone (PTML)
 * - 0340 to 0349: Telenor Pakistan
 * - 0355: Special Communications Organization (SCOM - Gilgit-Baltistan / AJK)
 */

export interface PhoneValidationResult {
  isValid: boolean;
  raw: string;
  normalized: string; // +923XXXXXXXXX
  formattedLocal: string; // 03XX XXXXXXX
  formattedIntl: string; // +92 3XX XXXXXXX
  operator?: string;
  error?: string;
}

export function detectOperator(prefix3Digits: string): string {
  // prefix3Digits is like "300", "312", "333", "345", "355"
  const p = prefix3Digits.substring(0, 2);
  const p3 = prefix3Digits.substring(0, 3);

  if (p3 === '355') return 'SCOM (AJK & GB)';
  if (p === '30' || p === '32') return 'Jazz / Warid 📶';
  if (p === '31') return 'Zong 4G 📶';
  if (p === '33') return 'Ufone 4G 📶';
  if (p === '34') return 'Telenor 📶';
  return 'Pakistani Mobile 📶';
}

export function validatePakistaniPhone(input: string): PhoneValidationResult {
  if (!input || typeof input !== 'string') {
    return {
      isValid: false,
      raw: '',
      normalized: '',
      formattedLocal: '',
      formattedIntl: '',
      error: 'Please enter a mobile phone number.',
    };
  }

  // Strip all non-digit characters except leading plus
  const cleaned = input.trim().replace(/[^\d+]/g, '');

  // Extract digits only
  let digits = cleaned.replace(/\D/g, '');

  // Handle various prefixes:
  // If starts with 0092, strip 0092
  if (digits.startsWith('0092')) {
    digits = digits.slice(4);
  }
  // If starts with 92, strip 92
  else if (digits.startsWith('92')) {
    digits = digits.slice(2);
  }
  // If starts with 0, strip 0
  else if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  // At this point, valid Pakistani mobile digits should start with 3 and have 10 digits total (3XXXXXXXXX)
  if (digits.length === 0) {
    return {
      isValid: false,
      raw: input,
      normalized: '',
      formattedLocal: '',
      formattedIntl: '',
      error: 'Please enter a mobile phone number.',
    };
  }

  if (!digits.startsWith('3')) {
    return {
      isValid: false,
      raw: input,
      normalized: '',
      formattedLocal: '',
      formattedIntl: '',
      error: 'Pakistani mobile numbers must start with 03 (e.g. 0300-9876543).',
    };
  }

  if (digits.length < 10) {
    return {
      isValid: false,
      raw: input,
      normalized: '',
      formattedLocal: '',
      formattedIntl: '',
      error: `Number is too short (${digits.length}/10 digits).`,
    };
  }

  if (digits.length > 10) {
    return {
      isValid: false,
      raw: input,
      normalized: '',
      formattedLocal: '',
      formattedIntl: '',
      error: `Number is too long (${digits.length}/10 digits).`,
    };
  }

  // Valid 10 digits starting with 3
  const prefix3 = digits.substring(0, 3);
  const operator = detectOperator(prefix3);

  const normalized = `+92${digits}`;
  const formattedLocal = `0${digits.substring(0, 3)} ${digits.substring(3)}`;
  const formattedIntl = `+92 ${digits.substring(0, 3)} ${digits.substring(3)}`;

  return {
    isValid: true,
    raw: input,
    normalized,
    formattedLocal,
    formattedIntl,
    operator,
  };
}
