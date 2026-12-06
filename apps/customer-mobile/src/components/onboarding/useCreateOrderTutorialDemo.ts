import { useEffect, useState } from 'react';
import { Image } from 'react-native';
import type { TutorialPartId } from './types';

// Unmodified compressed WebP thumbnail of the sample receipt (zero network dependency)
const SAMPLE_RECEIPT_THUMB = require('../../../assets/onboarding/receipt-sample-thumb.webp');
const MOCK_RECEIPT_IMAGE_URI =
  Image.resolveAssetSource(SAMPLE_RECEIPT_THUMB)?.uri ?? '';

const DEMO_VALUES = {
  product: 'Anker Zolo Power Bank 10K',
  recipient: 'Juan de la Cruz',
  totalAmount: '795.50',
  trackingId: 'JT0098437562019',
} as const;

export interface CreateOrderTutorialDemoState {
  isActive: boolean;
  previewSourceUri: string | null;
  isScanning: boolean;
  isOrderReady: boolean;
  isDetailsActive: boolean;
  product: string;
  recipient: string;
  totalAmount: string;
  trackingId: string;
  isTrackingIdLocked: boolean;
}

const IDLE_STATE: CreateOrderTutorialDemoState = {
  isActive: false,
  previewSourceUri: null,
  isScanning: false,
  isOrderReady: false,
  isDetailsActive: false,
  product: '',
  recipient: '',
  totalAmount: '',
  trackingId: '',
  isTrackingIdLocked: false,
};

/**
 * Drives the live mock demonstration on CreateOrderScreen while the `create_order`
 * tutorial is active without mutating real OrderDraftContext state:
 * - Step 1 (`create-order-receipt`): empty -> attach mock image -> scanning spinner -> ready
 * - Step 2 (`create-order-details`): sequential letter-by-letter typing into each field
 */
export const useCreateOrderTutorialDemo = (
  activePartId: TutorialPartId | null,
  activeStepId: string | null
): CreateOrderTutorialDemoState => {
  const [state, setState] = useState<CreateOrderTutorialDemoState>(IDLE_STATE);

  useEffect(() => {
    if (activePartId !== 'create_order') {
      setState(IDLE_STATE);
      return;
    }

    if (activeStepId === 'create-order-receipt-bad') {
      // Step 1 (Bad example): keep upload card in clean empty state
      setState({
        isActive: true,
        previewSourceUri: null,
        isScanning: false,
        isOrderReady: false,
        isDetailsActive: false,
        product: '',
        recipient: '',
        totalAmount: '',
        trackingId: '',
        isTrackingIdLocked: false,
      });
      return;
    }

    if (activeStepId === 'create-order-receipt-good') {
      // Step 2 (Good example): empty -> attach mock thumbnail -> scanning spinner -> ready
      setState({
        isActive: true,
        previewSourceUri: null,
        isScanning: false,
        isOrderReady: false,
        isDetailsActive: false,
        product: '',
        recipient: '',
        totalAmount: '',
        trackingId: '',
        isTrackingIdLocked: false,
      });

      // Phase 1: Attach mock receipt thumbnail & start scanning spinner
      const attachTimer = setTimeout(() => {
        setState((prev) => ({
          ...prev,
          previewSourceUri: MOCK_RECEIPT_IMAGE_URI,
          isScanning: true,
          isOrderReady: false,
          isDetailsActive: false,
        }));
      }, 650);

      // Phase 2: Finish scan & unlock Step 2
      const readyTimer = setTimeout(() => {
        setState((prev) => ({
          ...prev,
          previewSourceUri: MOCK_RECEIPT_IMAGE_URI,
          isScanning: false,
          isOrderReady: true,
          isDetailsActive: true,
        }));
      }, 2000);

      return () => {
        clearTimeout(attachTimer);
        clearTimeout(readyTimer);
      };
    }

    if (activeStepId === 'create-order-details') {
      // Receipt attached & scanned; fill all required fields immediately
      setState({
        isActive: true,
        previewSourceUri: MOCK_RECEIPT_IMAGE_URI,
        isScanning: false,
        isOrderReady: true,
        isDetailsActive: true,
        product: DEMO_VALUES.product,
        recipient: DEMO_VALUES.recipient,
        totalAmount: DEMO_VALUES.totalAmount,
        trackingId: DEMO_VALUES.trackingId,
        isTrackingIdLocked: true,
      });
      return;
    }

    // Active tour before first step resolves
    setState({
      ...IDLE_STATE,
      isActive: true,
    });
  }, [activePartId, activeStepId]);

  return state;
};
