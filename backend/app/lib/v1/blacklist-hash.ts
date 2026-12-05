import crypto from "node:crypto";
import { normalizeEmail } from "./otp";

function getBlacklistHmacSecret(): string {
  const secret =
    process.env.BLACKLIST_HMAC_SECRET?.trim() || process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "FATAL: BLACKLIST_HMAC_SECRET or JWT_SECRET environment variable is required for blacklist hashing."
    );
  }
  return secret;
}

/**
 * Normalizes Philippine phone numbers consistently before hashing
 * (strips spaces/hyphens; canonicalizes +639... / 639... -> 09...).
 */
export function normalizePhoneForHash(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+63") && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  if (digits.startsWith("63") && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

/**
 * Computes a non-reversible keyed HMAC-SHA256 hash of a normalized customer email
 * for blacklist retention without storing plaintext PII.
 */
export function hashBlacklistedEmail(email: string): string {
  const normalized = normalizeEmail(email);
  return crypto
    .createHmac("sha256", getBlacklistHmacSecret())
    .update(`blacklist-v1:email:${normalized}`)
    .digest("hex");
}

/**
 * Computes a non-reversible keyed HMAC-SHA256 hash of a normalized phone number
 * for blacklist retention without storing plaintext PII.
 */
export function hashBlacklistedPhone(phone: string): string {
  const normalized = normalizePhoneForHash(phone);
  return crypto
    .createHmac("sha256", getBlacklistHmacSecret())
    .update(`blacklist-v1:phone:${normalized}`)
    .digest("hex");
}
