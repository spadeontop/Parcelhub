export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export const MIN_ORDER_PRICE = 0;

const ALPHA_SPACE_REGEX = /^[A-Za-z\s]+$/;
const NUMERIC_PRICE_REGEX = /^-?\d+(\.\d+)?$/;

export function toTitleCase(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function validateRequiredText(
  value: string,
  fieldLabel: string
): ValidationResult<string> {
  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: false, error: `${fieldLabel} is required.` };
  }
  return { ok: true, value: trimmed };
}

/**
 * Validates that a name is a non-empty alpha-only string (letters and spaces only)
 * and returns the auto-capitalized (Title Case) value.
 */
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

/**
 * Validates that an order price input is a finite non-negative number.
 */
export function validateOrderPrice(
  value: string | number
): ValidationResult<number> {
  let numericValue: number;

  if (typeof value === 'number') {
    numericValue = value;
  } else {
    const trimmed = value.trim();
    if (!trimmed) {
      return { ok: false, error: 'Order total is required.' };
    }

    const cleaned = trimmed.replace(/^₱\s*/, '').replace(/,/g, '');
    if (!NUMERIC_PRICE_REGEX.test(cleaned)) {
      return { ok: false, error: 'Order total must be a valid number.' };
    }

    numericValue = Number(cleaned);
  }

  if (!Number.isFinite(numericValue)) {
    return { ok: false, error: 'Order total must be a valid number.' };
  }

  if (numericValue < MIN_ORDER_PRICE) {
    return {
      ok: false,
      error: `Order total must be at least ${MIN_ORDER_PRICE}.`,
    };
  }

  return { ok: true, value: numericValue };
}
