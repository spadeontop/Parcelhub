export const DEFAULT_USD_TO_PHP_RATE = 63.75;

export function fmtPhp(amount: number | null | undefined): string {
  const val = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const sign = val < 0 ? "-" : "";
  return `${sign}₱${Math.abs(val).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function fmtPhpCompact(amount: number | null | undefined): string {
  const val = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const sign = val < 0 ? "-" : "";
  return `${sign}₱${Math.abs(val).toLocaleString("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function fmtUsdToPhp(usd: number | null | undefined, rate = DEFAULT_USD_TO_PHP_RATE): string {
  const val = (typeof usd === "number" && Number.isFinite(usd) ? usd : 0) * rate;
  return `₱${val.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function fmtRelative(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function fmtStatusLabel(status: string): string {
  switch (status) {
    case "PENDING_INITIALIZATION":
      return "Draft";
    case "PAYMENT_REQUIRED":
      return "Awaiting Payment";
    case "AWAITING_PARCEL":
      return "Awaiting Parcel";
    case "READY_TO_CLAIM":
      return "Ready to Claim";
    case "CLAIMED":
      return "Claimed";
    case "CANCELLED":
      return "Cancelled";
    case "REFUNDED":
      return "Refunded";
    default:
      return status;
  }
}

export function statusTextClass(status: string): string {
  switch (status) {
    case "PENDING_INITIALIZATION":
      return "text-slate-500";
    case "PAYMENT_REQUIRED":
      return "text-amber-600";
    case "AWAITING_PARCEL":
      return "text-[#215cd4]";
    case "READY_TO_CLAIM":
      return "text-emerald-600";
    case "CLAIMED":
      return "text-emerald-700";
    case "CANCELLED":
      return "text-rose-600";
    case "REFUNDED":
      return "text-slate-600";
    default:
      return "text-slate-600";
  }
}

export function statusDotClass(status: string): string {
  switch (status) {
    case "PENDING_INITIALIZATION":
      return "bg-slate-400";
    case "PAYMENT_REQUIRED":
      return "bg-amber-500";
    case "AWAITING_PARCEL":
      return "bg-[#215cd4]";
    case "READY_TO_CLAIM":
      return "bg-emerald-500";
    case "CLAIMED":
      return "bg-emerald-600";
    case "CANCELLED":
      return "bg-rose-500";
    case "REFUNDED":
      return "bg-slate-500";
    default:
      return "bg-slate-400";
  }
}

export function fmtAuditAction(action: string): string {
  switch (action) {
    case "ACTIVATED":
      return "Deposit collected";
    case "COURIER_PAID":
      return "Courier paid";
    case "PHOTO_ATTACHED":
      return "Parcel photo logged";
    case "CLAIMED":
      return "Parcel claimed";
    case "CANCELLED":
      return "Order cancelled";
    case "REFUNDED":
      return "Refund released";
    default:
      return action;
  }
}

export function fmtAdminAction(action: string): string {
  switch (action) {
    case "ADMIN_LOGIN":
      return "Admin signed in";
    case "ADMIN_LOGOUT":
      return "Admin signed out";
    case "STAFF_CREATED":
      return "Added staff member";
    case "STAFF_UPDATED":
      return "Updated staff profile";
    case "STAFF_PASSWORD_RESET":
      return "Reset staff password";
    case "STAFF_DISABLED":
      return "Disabled staff account";
    case "STAFF_REACTIVATED":
      return "Reactivated staff account";
    case "CUSTOMER_BLACKLISTED":
      return "Restricted customer";
    case "CUSTOMER_RESTORED":
      return "Restored customer";
    case "AI_CONFIG_UPDATED":
      return "Updated AI settings";
    default:
      return action;
  }
}

export function fmtAiOutcome(outcome: string): string {
  switch (outcome) {
    case "OK":
      return "Verified";
    case "INVALID_SCREENSHOT":
      return "Invalid screenshot";
    case "TRACKING_MISSING":
      return "Missing tracking";
    case "DUPLICATE_TRACKING":
      return "Duplicate tracking";
    case "PROVIDER_ERROR":
      return "Provider error";
    default:
      return outcome;
  }
}
