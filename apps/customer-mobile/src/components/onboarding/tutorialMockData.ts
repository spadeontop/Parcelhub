import type { CustomerOrderSummary } from '../../types/api';
import type { StoredShopAppId } from '../../utils/storage';

const SAMPLE_TRACKING_BY_APP: Record<StoredShopAppId, string> = {
  shopee: 'SPXPH048291042',
  lazada: 'LEXPH928401736',
  tiktok: 'JNT8291047261',
  other: 'LBC910284719',
};

/**
 * Deterministic sample orders rendered in HomeScreen while an onboarding
 * tutorial spotlight is active. Keeps tutorial layout consistent for both
 * brand-new users (empty state) and returning users without mutating real
 * OrderContext or persisted storage.
 */
export const TUTORIAL_MOCK_ORDERS: readonly CustomerOrderSummary[] = [
  {
    id: 'tutorial-order-ready',
    ticketCode: 'PH-1042',
    trackingId: 'SPXPH048291042',
    productName: 'Wireless Earbuds Pro (Sample)',
    price: 45,
    status: 'READY_TO_CLAIM',
    timestamp: '2026-01-15T09:30:00.000Z',
    isClaimActive: false,
  },
  {
    id: 'tutorial-order-awaiting',
    ticketCode: 'PH-1043',
    trackingId: 'JNT8291047261',
    productName: 'USB-C Fast Charger (Sample)',
    price: 25,
    status: 'AWAITING_PARCEL',
    timestamp: '2026-01-15T08:15:00.000Z',
  },
  {
    id: 'tutorial-order-unpaid',
    ticketCode: 'PH-1044',
    trackingId: 'LBC910284719',
    productName: 'Phone Stand Holder (Sample)',
    price: 20,
    status: 'PAYMENT_REQUIRED',
    timestamp: '2026-01-14T16:40:00.000Z',
  },
  {
    id: 'tutorial-order-claimed',
    ticketCode: 'PH-1039',
    trackingId: 'SPXPH048290118',
    productName: 'Desk Mousepad (Sample)',
    price: 25,
    status: 'CLAIMED',
    timestamp: '2026-01-13T11:20:00.000Z',
  },
];

export function getTutorialMockOrders(
  preferredShopApps?: readonly StoredShopAppId[]
): readonly CustomerOrderSummary[] {
  const primaryApp = preferredShopApps?.[0];
  if (!primaryApp || primaryApp === 'shopee') {
    return TUTORIAL_MOCK_ORDERS;
  }
  const preferredTracking = SAMPLE_TRACKING_BY_APP[primaryApp];
  return TUTORIAL_MOCK_ORDERS.map((order, idx) =>
    idx === 0 ? { ...order, trackingId: preferredTracking } : order
  );
}
