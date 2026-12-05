export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

const ALPHA_SPACE_REGEX = /^[A-Za-z\s]+$/;
const MIDDLE_INITIAL_REGEX = /^[A-Za-z]$/;
const PH_PHONE_REGEX = /^09\d{9}$/;
const PASSWORD_SYMBOL_REGEX = /[!@#$%^&*(),.?":{}|<>_\-]/;

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email.trim());
}

export function toTitleCase(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function validateAlphaName(
  value: string,
  fieldLabel = 'Name'
): ValidationResult<string> {
  const normalized = value.trim().replace(/\s+/g, ' ');
  if (!normalized) {
    return { ok: false, error: `${fieldLabel} is required.` };
  }

  if (!ALPHA_SPACE_REGEX.test(normalized)) {
    return {
      ok: false,
      error: `${fieldLabel} must contain letters only (no numbers or special characters).`,
    };
  }

  return { ok: true, value: toTitleCase(normalized) };
}

export function validateMiddleInitial(value: string): ValidationResult<string | null> {
  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  if (!MIDDLE_INITIAL_REGEX.test(trimmed)) {
    return { ok: false, error: 'Middle initial must be a single letter (A–Z).' };
  }

  return { ok: true, value: trimmed.toUpperCase() };
}

export function validatePhoneNumber(value: string): ValidationResult<string> {
  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: false, error: 'Phone number is required.' };
  }

  if (!PH_PHONE_REGEX.test(trimmed)) {
    return {
      ok: false,
      error: 'Phone number must be in 09XXXXXXXXX format (11 digits).',
    };
  }

  return { ok: true, value: trimmed };
}

function getUtf8ByteLength(value: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value).length;
  }
  return unescape(encodeURIComponent(value)).length;
}

export function getPasswordRequirements(password: string) {
  return {
    hasMinLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: PASSWORD_SYMBOL_REGEX.test(password),
  };
}

export function validatePassword(value: string): ValidationResult<string> {
  if (value.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters.' };
  }

  if (getUtf8ByteLength(value) > 72) {
    return { ok: false, error: 'Password must not exceed 72 bytes.' };
  }

  if (!/[A-Z]/.test(value)) {
    return {
      ok: false,
      error: 'Password must contain at least one uppercase letter.',
    };
  }

  if (!/[a-z]/.test(value)) {
    return {
      ok: false,
      error: 'Password must contain at least one lowercase letter.',
    };
  }

  if (!/\d/.test(value)) {
    return { ok: false, error: 'Password must contain at least one number.' };
  }

  if (!PASSWORD_SYMBOL_REGEX.test(value)) {
    return { ok: false, error: 'Password must contain at least one symbol.' };
  }

  return { ok: true, value };
}
