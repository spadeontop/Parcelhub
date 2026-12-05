import { ACTION_LABELS, HUB_INFO, ORDER_FALLBACKS } from '../constants/terminology';
import { OrderStatus } from '../types/api';

export interface StatusLabelOptions {
  readonly isClaimActive?: boolean;
  readonly isRefundEligible?: boolean;
  readonly isRefunded?: boolean;
  readonly isPrepaid?: boolean;
}

export interface OrderStatusMeta {
  /** Compact 1–2 word label for Home 3-column buckets and tight row badges */
  readonly shortLabel: string;
  /** Standard full label for headers, filter pills, detail subtitles, and timelines */
  readonly label: string;
  /** Stage index (1–3) for the ActiveParcelCard 3-stage progress bar */
  readonly stageStep: 0 | 1 | 2 | 3;
  /** Default Home card CTA label for this status */
  readonly ctaLabel: string;
  /** Notification title */
  readonly notificationTitle: string;
  /** Notification body builder */
  readonly notificationBody: (itemName: string) => string;
  /** Toast shown when QrScreen detects transition into this status */
  readonly qrRedirectToast: string;
  /** Pill color tokens */
  readonly pill: {
    readonly containerStyle: {
      readonly backgroundColor: string;
      readonly borderColor?: string;
      readonly borderWidth?: number;
    };
    readonly textColor: string;
  };
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  PENDING_INITIALIZATION: {
    shortLabel: 'Draft',
    label: 'Draft Order',
    stageStep: 1,
    ctaLabel: ACTION_LABELS.completeOrder,
    notificationTitle: 'Draft Order',
    notificationBody: (name) => `${name} is waiting for you to complete order details.`,
    qrRedirectToast: 'Order updated! Opening Order Details.',
    pill: {
      containerStyle: { backgroundColor: '#f3f4f6' },
      textColor: '#6b7280',
    },
  },
  PAYMENT_REQUIRED: {
    shortLabel: 'Unpaid',
    label: 'Pay at Hub',
    stageStep: 1,
    ctaLabel: ACTION_LABELS.payAtHub,
    notificationTitle: 'Order Created — Pay at Hub',
    notificationBody: (name) =>
      `${name} was created. Show your Payment Pass at ${HUB_INFO.name} to complete payment.`,
    qrRedirectToast: 'Order updated! Opening Order Details.',
    pill: {
      containerStyle: {
        backgroundColor: '#fffbeb',
        borderColor: '#fef3c7',
        borderWidth: 1,
      },
      textColor: '#b45309',
    },
  },
  AWAITING_PARCEL: {
    shortLabel: 'Awaiting',
    label: 'Awaiting Parcel',
    stageStep: 2,
    ctaLabel: ACTION_LABELS.viewDetails,
    notificationTitle: 'Payment Verified',
    notificationBody: (name) =>
      `Payment received for ${name}. Now awaiting courier delivery to the hub.`,
    qrRedirectToast: 'Payment verified! Opening Order Details.',
    pill: {
      containerStyle: { backgroundColor: '#eff6ff' },
      textColor: '#2563eb',
    },
  },
  READY_TO_CLAIM: {
    shortLabel: 'Ready',
    label: 'Ready to Claim',
    stageStep: 3,
    ctaLabel: ACTION_LABELS.claimParcel,
    notificationTitle: 'Ready to Claim',
    notificationBody: (name) =>
      `${name} has arrived at ${HUB_INFO.name} and is ready to claim.`,
    qrRedirectToast: 'Parcel is ready to claim! Opening Order Details.',
    pill: {
      containerStyle: {
        backgroundColor: '#ecfdf5',
        borderColor: '#d1fae5',
        borderWidth: 1,
      },
      textColor: '#047857',
    },
  },
  CLAIMED: {
    shortLabel: 'Claimed',
    label: 'Claimed',
    stageStep: 3,
    ctaLabel: ACTION_LABELS.viewDetails,
    notificationTitle: 'Parcel Claimed',
    notificationBody: (name) =>
      `${name} has been claimed. Thank you for using ${HUB_INFO.brandName}!`,
    qrRedirectToast: 'Parcel claimed! Opening Order Details.',
    pill: {
      containerStyle: { backgroundColor: '#f1f5f9' },
      textColor: '#64748b',
    },
  },
  CANCELLED: {
    shortLabel: 'Cancelled',
    label: 'Cancelled',
    stageStep: 0,
    ctaLabel: ACTION_LABELS.viewDetails,
    notificationTitle: 'Order Cancelled',
    notificationBody: (name) => `${name} has been cancelled.`,
    qrRedirectToast: 'Order cancelled. Opening Order Details.',
    pill: {
      containerStyle: {
        backgroundColor: '#fef2f2',
        borderColor: '#fee2e2',
        borderWidth: 1,
      },
      textColor: '#b91c1c',
    },
  },
  REFUNDED: {
    shortLabel: 'Refunded',
    label: 'Refunded',
    stageStep: 0,
    ctaLabel: ACTION_LABELS.viewDetails,
    notificationTitle: 'Order Refunded',
    notificationBody: (name) =>
      `Your refund for ${name} has been completed at ${HUB_INFO.name}.`,
    qrRedirectToast: 'Order refunded. Opening Order Details.',
    pill: {
      containerStyle: {
        backgroundColor: '#f0f7ff',
        borderColor: '#dbeafe',
        borderWidth: 1,
      },
      textColor: '#4D7499',
    },
  },
};

/**
 * Full status label for headers, filter pills, detail subtitles, and timelines.
 */
export function getStatusLabel(
  status: OrderStatus,
  opts?: StatusLabelOptions
): string {
  if (status === 'PAYMENT_REQUIRED' && opts?.isPrepaid) {
    return 'Verify at Hub';
  }
  if (status === 'READY_TO_CLAIM' && opts?.isClaimActive) {
    return 'Claim Pass Active';
  }
  if (status === 'CANCELLED' && opts?.isRefundEligible && !opts?.isRefunded) {
    return 'Ready for Refund';
  }
  return ORDER_STATUS_META[status]?.label ?? status;
}

/**
 * Compact 1–2 word status label for tight UI slots (Home summary buckets, list pills).
 */
export function getStatusShortLabel(
  status: OrderStatus,
  opts?: StatusLabelOptions
): string {
  if (status === 'PAYMENT_REQUIRED' && opts?.isPrepaid) {
    return 'Verify';
  }
  if (status === 'READY_TO_CLAIM' && opts?.isClaimActive) {
    return 'Pass Active';
  }
  if (status === 'CANCELLED' && opts?.isRefundEligible && !opts?.isRefunded) {
    return 'Refund Due';
  }
  return ORDER_STATUS_META[status]?.shortLabel ?? status;
}

/**
 * Primary CTA label for the Home spotlight card.
 */
export function getStatusCtaLabel(
  status: OrderStatus,
  opts?: StatusLabelOptions
): string {
  if (status === 'PAYMENT_REQUIRED' && opts?.isPrepaid) {
    return ACTION_LABELS.verifyAtHub;
  }
  if (status === 'READY_TO_CLAIM' && opts?.isClaimActive) {
    return ACTION_LABELS.openPickupPass;
  }
  return ORDER_STATUS_META[status]?.ctaLabel ?? ACTION_LABELS.viewDetails;
}

/**
 * Stage index (1–3) for the ActiveParcelCard 3-stage progress bar.
 */
export function getOrderProgressStep(status: OrderStatus): number {
  return ORDER_STATUS_META[status]?.stageStep ?? 0;
}

/**
 * Exhaustive notification title & body for an order's current status (never leaks raw enums).
 */
export function getOrderNotificationCopy(order: {
  readonly status: OrderStatus;
  readonly productName?: string | null;
  readonly price?: number;
  readonly isRefundEligible?: boolean;
  readonly isRefunded?: boolean;
}): { readonly title: string; readonly body: string } {
  const itemName = order.productName?.trim() || ORDER_FALLBACKS.untitledOrder;
  const isPrepaid = order.price === 0;

  if (order.status === 'PAYMENT_REQUIRED' && isPrepaid) {
    return {
      title: 'Order Created — Verify at Hub',
      body: `${itemName} was created. Show your Verification Pass at ${HUB_INFO.name} to start tracking.`,
    };
  }

  if (order.status === 'AWAITING_PARCEL' && isPrepaid) {
    return {
      title: 'Order Verified',
      body: `${itemName} has been verified. Now awaiting courier delivery to the hub.`,
    };
  }

  if (order.status === 'CANCELLED' && order.isRefundEligible && !order.isRefunded) {
    return {
      title: 'Order Cancelled — Ready for Refund',
      body: `${itemName} was cancelled. Claim your refund at ${HUB_INFO.name}.`,
    };
  }

  const meta = ORDER_STATUS_META[order.status];
  if (!meta) {
    return {
      title: 'Order Update',
      body: `${itemName} has a new status update.`,
    };
  }

  return {
    title: meta.notificationTitle,
    body: meta.notificationBody(itemName),
  };
}

/**
 * Toast message shown when QrScreen redirects after a live order status transition.
 */
export function getQrRedirectToast(status?: OrderStatus): string {
  if (!status || !ORDER_STATUS_META[status]) {
    return 'Order updated! Opening Order Details.';
  }
  return ORDER_STATUS_META[status].qrRedirectToast;
}

/**
 * Pill surface and text color tokens for status badges.
 */
export function getStatusPillStyles(status: OrderStatus): {
  containerStyle: { backgroundColor: string; borderColor?: string; borderWidth?: number };
  textColor: string;
} {
  return (
    ORDER_STATUS_META[status]?.pill ?? {
      containerStyle: { backgroundColor: '#f3f4f6' },
      textColor: '#374151',
    }
  );
}
