export const MIN_ORDER_PRICE = 0;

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
 * Validates that an order price is a finite non-negative number.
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

  return { ok: true, value };
}

const MIDDLE_INITIAL_REGEX = /^[A-Za-z]$/;
const PH_PHONE_REGEX = /^09\d{9}$/;
const PASSWORD_SYMBOL_REGEX = /[!@#$%^&*(),.?":{}|<>_\-]/;

/**
 * Validates an optional middle initial (1 letter only, uppercased).
 */
export function validateMiddleInitial(
  value: unknown
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (value === undefined || value === null) {
    return { ok: true, value: null };
  }

  if (typeof value !== "string") {
    return { ok: false, error: "middleInitial must be a string" };
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  if (!MIDDLE_INITIAL_REGEX.test(trimmed)) {
    return { ok: false, error: "middleInitial must be a single letter (A-Z)" };
  }

  return { ok: true, value: trimmed.toUpperCase() };
}

/**
 * Validates a Philippine mobile number in 09XXXXXXXXX format (11 digits).
 */
export function validatePhoneNumber(
  value: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof value !== "string") {
    return { ok: false, error: "phoneNumber must be a string" };
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: false, error: "phoneNumber is required" };
  }

  if (!PH_PHONE_REGEX.test(trimmed)) {
    return {
      ok: false,
      error: "phoneNumber must be in 09XXXXXXXXX format (11 digits)",
    };
  }

  return { ok: true, value: trimmed };
}

/**
 * Validates password strength matching frontend requirements and bcrypt's 72-byte limit.
 */
export function validatePassword(
  value: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof value !== "string" || value.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters" };
  }

  if (Buffer.byteLength(value, "utf-8") > 72) {
    return { ok: false, error: "Password must not exceed 72 bytes" };
  }

  if (!/[A-Z]/.test(value)) {
    return {
      ok: false,
      error: "Password must contain at least one uppercase letter",
    };
  }

  if (!/[a-z]/.test(value)) {
    return {
      ok: false,
      error: "Password must contain at least one lowercase letter",
    };
  }

  if (!/\d/.test(value)) {
    return { ok: false, error: "Password must contain at least one number" };
  }

  if (!PASSWORD_SYMBOL_REGEX.test(value)) {
    return { ok: false, error: "Password must contain at least one symbol" };
  }

  return { ok: true, value };
}
