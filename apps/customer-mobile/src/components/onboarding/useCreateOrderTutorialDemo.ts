import { useEffect, useRef, useState } from 'react';
import type { ImageSourcePropType } from 'react-native';
import type { TutorialPartId } from './types';

// Unmodified compressed WebP thumbnail of the sample receipt (zero network dependency)
const SAMPLE_RECEIPT_THUMB: ImageSourcePropType = require('../../../assets/onboarding/receipt-sample-thumb.webp');

const DEMO_VALUES = {
  product: 'Anker Zolo Power Bank 10K',
  recipient: 'Juan de la Cruz',
  totalAmount: '795.50',
  trackingId: 'JT0098437562019',
} as const;

export interface CreateOrderTutorialDemoState {
  isActive: boolean;
  previewSource: ImageSourcePropType | null;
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
  previewSource: null,
  isScanning: false,
  isOrderReady: false,
  isDetailsActive: false,
  product: '',
  recipient: '',
  totalAmount: '',
  trackingId: '',
  isTrackingIdLocked: false,
};

const ATTACHED_READY_STATE: CreateOrderTutorialDemoState = {
  isActive: true,
  previewSource: SAMPLE_RECEIPT_THUMB,
  isScanning: false,
  isOrderReady: true,
  isDetailsActive: true,
  product: '',
  recipient: '',
  totalAmount: '',
  trackingId: '',
  isTrackingIdLocked: false,
};

/**
 * Drives the live mock demonstration on CreateOrderScreen while the `create_order`
 * tutorial is active without mutating real OrderDraftContext state:
 * - Step 1 (`create-order-receipt-intro`): one-shot empty -> attach -> scanning -> ready
 * - Steps 2-3 (`create-order-receipt-good` / `bad`): stays attached & ready
 * - Step 4 (`create-order-details`): fills all required fields immediately
 */
export const useCreateOrderTutorialDemo = (
  activePartId: TutorialPartId | null,
  activeStepId: string | null
): CreateOrderTutorialDemoState => {
  const [state, setState] = useState<CreateOrderTutorialDemoState>(IDLE_STATE);
  const hasPlayedAttachDemoRef = useRef(false);

  useEffect(() => {
    if (activePartId !== 'create_order') {
      hasPlayedAttachDemoRef.current = false;
      setState(IDLE_STATE);
      return;
    }

    if (activeStepId === 'create-order-receipt-intro') {
      // One-shot per tour session: going back to Step 1 keeps the receipt attached without replaying
      if (hasPlayedAttachDemoRef.current) {
        setState(ATTACHED_READY_STATE);
        return;
      }

      setState({
        ...IDLE_STATE,
        isActive: true,
      });

      // Phase 1: Attach mock receipt thumbnail & start scanning spinner
      const attachTimer = setTimeout(() => {
        setState((prev) => ({
          ...prev,
          previewSource: SAMPLE_RECEIPT_THUMB,
          isScanning: true,
          isOrderReady: false,
          isDetailsActive: false,
        }));
      }, 650);

      // Phase 2: Finish scan & unlock Step 2
      const readyTimer = setTimeout(() => {
        hasPlayedAttachDemoRef.current = true;
        setState(ATTACHED_READY_STATE);
      }, 2000);

      return () => {
        clearTimeout(attachTimer);
        clearTimeout(readyTimer);
      };
    }

    if (
      activeStepId === 'create-order-receipt-good' ||
      activeStepId === 'create-order-receipt-bad'
    ) {
      hasPlayedAttachDemoRef.current = true;
      setState(ATTACHED_READY_STATE);
      return;
    }

    if (activeStepId === 'create-order-details') {
      hasPlayedAttachDemoRef.current = true;
      // Receipt attached & scanned; fill all required fields immediately
      setState({
        ...ATTACHED_READY_STATE,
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
