import React from 'react';
import { ScreenshotSourceApp } from '../../types/api';
import {
  InteractiveGuidePlayer,
  InteractiveGuideStep,
} from './InteractiveGuidePlayer';

const SHOPEE_EXPAND_IMAGE = require('../../../assets/onboarding/receipt-guide-shopee-expand.webp');
const SHOPEE_FULL_IMAGE = require('../../../assets/onboarding/receipt-guide-shopee-full.webp');
const LAZADA_EXPAND_IMAGE = require('../../../assets/onboarding/receipt-guide-lazada-expand.webp');
const LAZADA_FULL_IMAGE = require('../../../assets/onboarding/receipt-guide-lazada-full.webp');

const TIKTOK_STEP_1 = require('../../../assets/onboarding/tiktok-guide-1.webp');
const TIKTOK_STEP_2 = require('../../../assets/onboarding/tiktok-guide-2.webp');
const TIKTOK_STEP_3 = require('../../../assets/onboarding/tiktok-guide-3.webp');
const TIKTOK_STEP_4 = require('../../../assets/onboarding/tiktok-guide-4.webp');
const TIKTOK_STEP_5 = require('../../../assets/onboarding/tiktok-guide-5.webp');

const TIKTOK_ASPECT = 453 / 977;
const LEGACY_EXPAND_ASPECT = 580 / 241;
const LEGACY_FULL_ASPECT = 580 / 956;

const TIKTOK_GUIDE_STEPS: readonly InteractiveGuideStep[] = [
  {
    id: 'tiktok-profile-orders',
    image: TIKTOK_STEP_1,
    imageAspect: TIKTOK_ASPECT,
    caption: '1. Tap "Your orders" on profile',
    durationMs: 1450,
    camera: { focusX: 0.5, focusY: 0.29, scale: 1.85 },
    pointer: { x: 0.503, y: 0.298, glideMs: 360, tapAtMs: 560 },
  },
  {
    id: 'tiktok-orders-receive',
    image: TIKTOK_STEP_2,
    imageAspect: TIKTOK_ASPECT,
    caption: '2. Open "To receive" (or To ship)',
    durationMs: 1450,
    camera: { focusX: 0.5, focusY: 0.14, scale: 1.85 },
    pointer: { x: 0.5, y: 0.119, glideMs: 380, tapAtMs: 560 },
  },
  {
    id: 'tiktok-select-order',
    image: TIKTOK_STEP_3,
    imageAspect: TIKTOK_ASPECT,
    caption: '3. Tap your order',
    durationMs: 1400,
    camera: { focusX: 0.35, focusY: 0.25, scale: 1.7 },
    pointer: { x: 0.131, y: 0.285, glideMs: 360, tapAtMs: 520 },
  },
  {
    id: 'tiktok-expand-total',
    image: TIKTOK_STEP_4,
    imageAspect: TIKTOK_ASPECT,
    caption: '4. Tap arrow next to Total',
    durationMs: 1550,
    camera: { focusX: 0.72, focusY: 0.71, scale: 2.05 },
    pointer: { x: 0.939, y: 0.724, glideMs: 420, tapAtMs: 620 },
  },
  {
    id: 'tiktok-tracking-zoom',
    image: TIKTOK_STEP_5,
    imageAspect: TIKTOK_ASPECT,
    caption: '5. Verify tracking number shows',
    durationMs: 1650,
    camera: { focusX: 0.5, focusY: 0.93, scale: 1.95 },
    highlight: {
      x: 0.025,
      y: 0.922,
      width: 0.95,
      height: 0.056,
      borderRadius: 8,
    },
  },
  {
    id: 'tiktok-screenshot-full',
    image: TIKTOK_STEP_5,
    imageAspect: TIKTOK_ASPECT,
    caption: '6. Screenshot full order details',
    durationMs: 2100,
    camera: { focusX: 0.5, focusY: 0.5, scale: 1 },
    highlight: {
      x: 0.025,
      y: 0.922,
      width: 0.95,
      height: 0.056,
      borderRadius: 8,
    },
  },
];

function buildLegacySteps(
  expandImage: typeof SHOPEE_EXPAND_IMAGE,
  fullImage: typeof SHOPEE_FULL_IMAGE
): readonly InteractiveGuideStep[] {
  return [
    {
      id: 'legacy-expand',
      image: expandImage,
      imageAspect: LEGACY_EXPAND_ASPECT,
      caption: '1. Tap arrow to expand',
      durationMs: 1850,
      camera: { focusX: 0.75, focusY: 0.58, scale: 1.45 },
      pointer: { x: 0.935, y: 0.58, glideMs: 400, tapAtMs: 680 },
    },
    {
      id: 'legacy-tracking',
      image: fullImage,
      imageAspect: LEGACY_FULL_ASPECT,
      caption: '2. Check tracking number',
      durationMs: 1650,
      camera: { focusX: 0.5, focusY: 0.91, scale: 1.85 },
    },
    {
      id: 'legacy-full',
      image: fullImage,
      imageAspect: LEGACY_FULL_ASPECT,
      caption: '3. Screenshot full order',
      durationMs: 2200,
      camera: { focusX: 0.5, focusY: 0.5, scale: 1 },
    },
  ];
}

export interface ReceiptErrorGuideConfig {
  readonly title: string;
  readonly description: string;
  readonly steps: readonly InteractiveGuideStep[];
}

export const RECEIPT_ERROR_GUIDE_CONFIG: Record<
  ScreenshotSourceApp,
  ReceiptErrorGuideConfig
> = {
  shopee: {
    title: 'How to Capture Shopee Receipt',
    description: 'Expand your order details so the tracking number is visible.',
    steps: buildLegacySteps(SHOPEE_EXPAND_IMAGE, SHOPEE_FULL_IMAGE),
  },
  lazada: {
    title: 'How to Capture Lazada Receipt',
    description: 'Expand your order details so the tracking number is visible.',
    steps: buildLegacySteps(LAZADA_EXPAND_IMAGE, LAZADA_FULL_IMAGE),
  },
  tiktok: {
    title: 'How to Capture TikTok Receipt',
    description: 'Open your order and expand Total so the tracking number is visible.',
    steps: TIKTOK_GUIDE_STEPS,
  },
  unknown: {
    title: 'How to Capture Your Receipt',
    description: 'Open your order and expand Total so the tracking number is visible.',
    steps: TIKTOK_GUIDE_STEPS,
  },
};

interface ReceiptErrorGuideStepPreviewProps {
  readonly steps: readonly InteractiveGuideStep[];
}

export const ReceiptErrorGuideStepPreview: React.FC<
  ReceiptErrorGuideStepPreviewProps
> = ({ steps }) => <InteractiveGuidePlayer steps={steps} />;
