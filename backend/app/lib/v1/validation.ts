export const MIN_ORDER_PRICE = 0;
export const MAX_ORDER_PRICE = 50_000;

const ALPHA_SPACE_REGEX = /^[A-Za-z\s]+$/;

/**
 * Normalizes whitespace and capitalizes the first letter of each word.
 */
export function toTitleCase(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Validates that a name is a non-empty alpha-only string (letters and spaces only)
 * and returns the auto-capitalized (Title Case) value.
 */
export function validateAlphaName(
  value: unknown,
  fieldLabel = "Name"
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof value !== "string") {
    return { ok: false, error: `${fieldLabel} must be a string` };
  }

  const normalized = value.trim().replace(/\s+/g, " ");
  if (!normalized) {
    return { ok: false, error: `${fieldLabel} is required` };
  }

  if (!ALPHA_SPACE_REGEX.test(normalized)) {
    return {
      ok: false,
      error: `${fieldLabel} must contain letters only (no numbers or special characters)`,
    };
  }

  return { ok: true, value: toTitleCase(normalized) };
}

/**
 * Validates that an order price is a finite number within [MIN_ORDER_PRICE, MAX_ORDER_PRICE].
 */
export function validateOrderPrice(
  value: unknown
): { ok: true; value: number } | { ok: false; error: string } {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { ok: false, error: "Price must be a valid number" };
  }

  if (value < MIN_ORDER_PRICE) {
    return {
      ok: false,
      error: `Price must be at least ${MIN_ORDER_PRICE}`,
    };
  }

  if (value > MAX_ORDER_PRICE) {
    return {
      ok: false,
      error: `Price must not exceed ${MAX_ORDER_PRICE}`,
    };
  }

  return { ok: true, value };
}
