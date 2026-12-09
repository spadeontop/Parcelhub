import { ScreenshotSourceApp } from '../../types/api';
import { InteractiveGuideStep } from './InteractiveGuidePlayer';

export type SelectableGuideApp = Exclude<ScreenshotSourceApp, 'unknown'>;

const LAZADA_STEP_1 = require('../../../assets/onboarding/lazada/receipt1-account.webp');
const LAZADA_STEP_2 = require('../../../assets/onboarding/lazada/receipt2-toreceive.webp');
const LAZADA_STEP_3 = require('../../../assets/onboarding/lazada/receipt3-order-details.webp');
const LAZADA_STEP_4 = require('../../../assets/onboarding/lazada/receipt4-delivery-detail.webp');

const SHOPEE_STEP_1 = require('../../../assets/onboarding/shopee/receipt1-profile.webp');
const SHOPEE_STEP_2 = require('../../../assets/onboarding/shopee/receipt2-toreceive.webp');
const SHOPEE_STEP_3 = require('../../../assets/onboarding/shopee/receipt3-details.webp');

const TIKTOK_STEP_1 = require('../../../assets/onboarding/tiktok-guide-1.webp');
const TIKTOK_STEP_2 = require('../../../assets/onboarding/tiktok-guide-2.webp');
const TIKTOK_STEP_3 = require('../../../assets/onboarding/tiktok-guide-3.webp');
const TIKTOK_STEP_4 = require('../../../assets/onboarding/tiktok-guide-4.webp');
const TIKTOK_STEP_5 = require('../../../assets/onboarding/tiktok-guide-5.webp');

const LAZADA_ASPECT = 480 / 1019;
const SHOPEE_ASPECT = 480 / 1019;
const TIKTOK_ASPECT = 453 / 977;

const SHOPEE_GUIDE_STEPS: readonly InteractiveGuideStep[] = [
  {
    id: 'shopee-profile-toreceive',
    image: SHOPEE_STEP_1,
    imageAspect: SHOPEE_ASPECT,
    caption: '1. Tap To Receive',
    durationMs: 1450,
    camera: { focusX: 0.62, focusY: 0.37, scale: 1.85 },
    pointer: { x: 0.625, y: 0.369, glideMs: 360, tapAtMs: 560 },
  },
  {
    id: 'shopee-select-order',
    image: SHOPEE_STEP_2,
    imageAspect: SHOPEE_ASPECT,
    caption: '2. Tap your order',
    durationMs: 1450,
    camera: { focusX: 0.5, focusY: 0.69, scale: 1.65 },
    pointer: { x: 0.45, y: 0.68, glideMs: 360, tapAtMs: 540 },
  },
  {
    id: 'shopee-tracking-zoom',
    image: SHOPEE_STEP_3,
    imageAspect: SHOPEE_ASPECT,
    caption: '3. Tracking # appears',
    durationMs: 1650,
    camera: { focusX: 0.5, focusY: 0.26, scale: 1.85 },
    highlight: {
      x: 0.03,
      y: 0.232,
      width: 0.94,
      height: 0.055,
      borderRadius: 8,
    },
  },
  {
    id: 'shopee-screenshot-full',
    image: SHOPEE_STEP_3,
    imageAspect: SHOPEE_ASPECT,
    caption: '4. Screenshot full page',
    durationMs: 2400,
    camera: { focusX: 0.5, focusY: 0.5, scale: 1 },
    highlight: {
      x: 0.03,
      y: 0.232,
      width: 0.94,
      height: 0.055,
      borderRadius: 8,
    },
    isScreenshot: true,
  },
];

const TIKTOK_GUIDE_STEPS: readonly InteractiveGuideStep[] = [
  {
    id: 'tiktok-profile-orders',
    image: TIKTOK_STEP_1,
    imageAspect: TIKTOK_ASPECT,
    caption: '1. Tap Your orders',
    durationMs: 1450,
    camera: { focusX: 0.5, focusY: 0.29, scale: 1.85 },
    pointer: { x: 0.503, y: 0.298, glideMs: 360, tapAtMs: 560 },
  },
  {
    id: 'tiktok-orders-receive',
    image: TIKTOK_STEP_2,
    imageAspect: TIKTOK_ASPECT,
    caption: '2. Open To receive',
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
    caption: '4. Expand Total arrow',
    durationMs: 1550,
    camera: { focusX: 0.72, focusY: 0.71, scale: 2.05 },
    pointer: { x: 0.939, y: 0.724, glideMs: 420, tapAtMs: 620 },
  },
  {
    id: 'tiktok-tracking-zoom',
    image: TIKTOK_STEP_5,
    imageAspect: TIKTOK_ASPECT,
    caption: '5. Tracking # appears',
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
    caption: '6. Screenshot full page',
    durationMs: 2400,
    camera: { focusX: 0.5, focusY: 0.5, scale: 1 },
    highlight: {
      x: 0.025,
      y: 0.922,
      width: 0.95,
      height: 0.056,
      borderRadius: 8,
    },
    isScreenshot: true,
  },
];

const LAZADA_GUIDE_STEPS: readonly InteractiveGuideStep[] = [
  {
    id: 'lazada-account-toreceive',
    image: LAZADA_STEP_1,
    imageAspect: LAZADA_ASPECT,
    caption: '1. Tap To Receive',
    durationMs: 1450,
    camera: { focusX: 0.5, focusY: 0.44, scale: 1.85 },
    pointer: { x: 0.5, y: 0.449, glideMs: 360, tapAtMs: 560 },
  },
  {
    id: 'lazada-select-order',
    image: LAZADA_STEP_2,
    imageAspect: LAZADA_ASPECT,
    caption: '2. Tap your order',
    durationMs: 1450,
    camera: { focusX: 0.5, focusY: 0.28, scale: 1.65 },
    pointer: { x: 0.45, y: 0.27, glideMs: 360, tapAtMs: 540 },
  },
  {
    id: 'lazada-delivery-details',
    image: LAZADA_STEP_3,
    imageAspect: LAZADA_ASPECT,
    caption: '3. Tap Delivery Details',
    durationMs: 1500,
    camera: { focusX: 0.35, focusY: 0.14, scale: 1.9 },
    pointer: { x: 0.23, y: 0.148, glideMs: 380, tapAtMs: 560 },
  },
  {
    id: 'lazada-tracking-zoom',
    image: LAZADA_STEP_4,
    imageAspect: LAZADA_ASPECT,
    caption: '4. Tracking # appears',
    durationMs: 1650,
    camera: { focusX: 0.5, focusY: 0.35, scale: 1.85 },
    highlight: {
      x: 0.03,
      y: 0.335,
      width: 0.94,
      height: 0.042,
      borderRadius: 8,
    },
  },
  {
    id: 'lazada-screenshot-full',
    image: LAZADA_STEP_4,
    imageAspect: LAZADA_ASPECT,
    caption: '5. Screenshot full page',
    durationMs: 2400,
    camera: { focusX: 0.5, focusY: 0.5, scale: 1 },
    highlight: {
      x: 0.03,
      y: 0.335,
      width: 0.94,
      height: 0.042,
      borderRadius: 8,
    },
    isScreenshot: true,
  },
];

export const RECEIPT_ERROR_GUIDE_STEPS: Record<
  SelectableGuideApp,
  readonly InteractiveGuideStep[]
> = {
  shopee: SHOPEE_GUIDE_STEPS,
  lazada: LAZADA_GUIDE_STEPS,
  tiktok: TIKTOK_GUIDE_STEPS,
};
