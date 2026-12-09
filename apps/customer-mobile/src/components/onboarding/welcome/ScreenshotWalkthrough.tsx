import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Image,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Camera, Check, Pointer } from 'lucide-react-native';

export interface WalkthroughFrame {
  readonly source: ImageSourcePropType;
  readonly label: string;
  readonly focusX: number;
  readonly focusY: number;
  readonly zoom: number;
  readonly box: {
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
  };
  readonly isSearchTyping?: boolean;
  readonly isQuickFillTyping?: boolean;
  readonly isLazadaStreetTyping?: boolean;
  readonly isDone?: boolean;
  readonly isScreenshot?: boolean;
}

const SEARCH_QUERY = "Lily's Catering Hub, Yati, Liloan";
const QUICKFILL_QUERY = "Lily's Catering Hub, Yati, Liloan, Cebu, 6002";
const LAZADA_STREET_QUERY = "Lily's Catering Service Central Nautical Highway";

const TypingText = React.memo(function TypingText({
  active,
  text,
  placeholder,
  style,
}: {
  readonly active: boolean;
  readonly text: string;
  readonly placeholder: string;
  readonly style: object;
}) {
  const [typedChars, setTypedChars] = useState(0);

  useEffect(() => {
    if (!active) {
      setTypedChars(0);
      return;
    }

    setTypedChars(0);
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const startTimer = setTimeout(() => {
      intervalId = setInterval(() => {
        setTypedChars((prev) => {
          if (prev >= text.length) {
            if (intervalId) clearInterval(intervalId);
            return prev;
          }
          return Math.min(text.length, prev + 2);
        });
      }, 80);
    }, 1150);

    return () => {
      clearTimeout(startTimer);
      if (intervalId) clearInterval(intervalId);
    };
  }, [active, text]);

  return (
    <Text numberOfLines={2} style={style}>
      {typedChars === 0 ? placeholder : `${text.slice(0, typedChars)}|`}
    </Text>
  );
});

export const TIKTOK_ADDRESS_FRAMES: readonly WalkthroughFrame[] = [
  {
    source: require('../../../../assets/onboarding/tiktok/step1-home.webp'),
    label: '1 / 8 · Tap Profile',
    focusX: 0.72,
    focusY: 0.9,
    zoom: 1.18,
    box: { x: 0.8, y: 0.938, w: 0.19, h: 0.058 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/step2-profile.webp'),
    label: '2 / 8 · Tap Your orders',
    focusX: 0.5,
    focusY: 0.25,
    zoom: 1.1,
    box: { x: 0.35, y: 0.276, w: 0.29, h: 0.04 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/step3-orders.webp'),
    label: '3 / 8 · Tap Address book',
    focusX: 0.68,
    focusY: 0.24,
    zoom: 1.15,
    box: { x: 0.83, y: 0.256, w: 0.16, h: 0.086 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/step4-addresses.webp'),
    label: '4 / 8 · Tap + Add address',
    focusX: 0.5,
    focusY: 0.16,
    zoom: 1.0,
    box: { x: 0.03, y: 0.072, w: 0.94, h: 0.048 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/step5-add-form.webp'),
    label: '5 / 8 · Tap Select address',
    focusX: 0.5,
    focusY: 0.3,
    zoom: 1.0,
    box: { x: 0.04, y: 0.352, w: 0.92, h: 0.058 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/step6-search.webp'),
    label: '6 / 8 · Type hub address',
    focusX: 0.5,
    focusY: 0.14,
    zoom: 1.0,
    box: { x: 0.12, y: 0.012, w: 0.84, h: 0.044 },
    isSearchTyping: true,
  },
  {
    source: require('../../../../assets/onboarding/tiktok/step6-search.webp'),
    label: '7 / 8 · Pick ParcelHub',
    focusX: 0.5,
    focusY: 0.16,
    zoom: 1.0,
    box: { x: 0.03, y: 0.118, w: 0.9, h: 0.064 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/step7-saved.webp'),
    label: '8 / 8 · Hub address saved!',
    focusX: 0.5,
    focusY: 0.32,
    zoom: 1.0,
    box: { x: 0.03, y: 0.355, w: 0.92, h: 0.112 },
    isDone: true,
  },
];

export const TIKTOK_RECEIPT_FRAMES: readonly WalkthroughFrame[] = [
  {
    source: require('../../../../assets/onboarding/tiktok/step2-profile.webp'),
    label: '1 / 6 · Tap Your orders',
    focusX: 0.5,
    focusY: 0.24,
    zoom: 1.0,
    box: { x: 0.35, y: 0.276, w: 0.29, h: 0.04 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/receipt2-orders.webp'),
    label: '2 / 6 · Tap To receive',
    focusX: 0.5,
    focusY: 0.16,
    zoom: 1.0,
    box: { x: 0.41, y: 0.085, w: 0.18, h: 0.072 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/receipt3-toreceive.webp'),
    label: '3 / 6 · Open your order',
    focusX: 0.5,
    focusY: 0.24,
    zoom: 1.0,
    box: { x: 0.03, y: 0.118, w: 0.94, h: 0.252 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/receipt4-details-collapsed.webp'),
    label: '4 / 6 · Expand Total arrow',
    focusX: 0.5,
    focusY: 0.74,
    zoom: 1.0,
    box: { x: 0.68, y: 0.704, w: 0.29, h: 0.042 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/receipt5-details-expanded.webp'),
    label: '5 / 6 · Tracking number ready!',
    focusX: 0.5,
    focusY: 0.84,
    zoom: 1.0,
    box: { x: 0.03, y: 0.935, w: 0.94, h: 0.033 },
    isDone: true,
  },
  {
    source: require('../../../../assets/onboarding/tiktok/receipt5-details-expanded.webp'),
    label: '6 / 6 · Screenshot receipt',
    focusX: 0.5,
    focusY: 0.78,
    zoom: 0.78,
    box: { x: 0.03, y: 0.935, w: 0.94, h: 0.033 },
    isScreenshot: true,
  },
];

export const SHOPEE_ADDRESS_FRAMES: readonly WalkthroughFrame[] = [
  {
    source: require('../../../../assets/onboarding/shopee/step1-profile.webp'),
    label: '1 / 8 · Tap Settings',
    focusX: 0.72,
    focusY: 0.08,
    zoom: 1.15,
    box: { x: 0.67, y: 0.044, w: 0.1, h: 0.046 },
  },
  {
    source: require('../../../../assets/onboarding/shopee/step2-settings.webp'),
    label: '2 / 8 · Tap My Addresses',
    focusX: 0.5,
    focusY: 0.22,
    zoom: 1.0,
    box: { x: 0.02, y: 0.2, w: 0.96, h: 0.056 },
  },
  {
    source: require('../../../../assets/onboarding/shopee/step3-addresses.webp'),
    label: '3 / 8 · Tap + Add a new address',
    focusX: 0.5,
    focusY: 0.91,
    zoom: 1.0,
    box: { x: 0.03, y: 0.922, w: 0.94, h: 0.05 },
  },
  {
    source: require('../../../../assets/onboarding/shopee/step4-new-address.webp'),
    label: '4 / 8 · Paste hub address',
    focusX: 0.5,
    focusY: 0.22,
    zoom: 1.0,
    box: { x: 0.05, y: 0.19, w: 0.9, h: 0.062 },
    isQuickFillTyping: true,
  },
  {
    source: require('../../../../assets/onboarding/shopee/step5-quickfill.webp'),
    label: '5 / 8 · Tap Fill',
    focusX: 0.78,
    focusY: 0.24,
    zoom: 1.1,
    box: { x: 0.79, y: 0.25, w: 0.14, h: 0.028 },
  },
  {
    source: require('../../../../assets/onboarding/shopee/step6-filled.webp'),
    label: '6 / 8 · Enter name & phone',
    focusX: 0.5,
    focusY: 0.42,
    zoom: 1.0,
    box: { x: 0.03, y: 0.355, w: 0.94, h: 0.118 },
  },
  {
    source: require('../../../../assets/onboarding/shopee/step7-submit.webp'),
    label: '7 / 8 · Tap Submit',
    focusX: 0.5,
    focusY: 0.91,
    zoom: 1.0,
    box: { x: 0.02, y: 0.922, w: 0.96, h: 0.052 },
  },
  {
    source: require('../../../../assets/onboarding/shopee/step8-saved.webp'),
    label: '8 / 8 · Hub address saved!',
    focusX: 0.5,
    focusY: 0.32,
    zoom: 1.0,
    box: { x: 0.02, y: 0.282, w: 0.96, h: 0.095 },
    isDone: true,
  },
];

export const LAZADA_ADDRESS_FRAMES: readonly WalkthroughFrame[] = [
  {
    source: require('../../../../assets/onboarding/lazada/step1-account.webp'),
    label: '1 / 7 · Tap Settings',
    focusX: 0.9,
    focusY: 0.05,
    zoom: 1.15,
    box: { x: 0.9, y: 0.01, w: 0.085, h: 0.036 },
  },
  {
    source: require('../../../../assets/onboarding/lazada/step2-settings.webp'),
    label: '2 / 7 · Tap Address Book',
    focusX: 0.5,
    focusY: 0.2,
    zoom: 1.0,
    box: { x: 0.03, y: 0.173, w: 0.94, h: 0.062 },
  },
  {
    source: require('../../../../assets/onboarding/lazada/step3-addresses.webp'),
    label: '3 / 7 · Tap + Add address',
    focusX: 0.5,
    focusY: 0.12,
    zoom: 1.0,
    box: { x: 0.03, y: 0.071, w: 0.94, h: 0.084 },
  },
  {
    source: require('../../../../assets/onboarding/lazada/step4-add-form.webp'),
    label: '4 / 7 · Enter Street/Building',
    focusX: 0.5,
    focusY: 0.28,
    zoom: 1.0,
    box: { x: 0.03, y: 0.262, w: 0.94, h: 0.048 },
    isLazadaStreetTyping: true,
  },
  {
    source: require('../../../../assets/onboarding/lazada/step5-search-pick.webp'),
    label: '5 / 7 · Pick ParcelHub',
    focusX: 0.5,
    focusY: 0.35,
    zoom: 1.0,
    box: { x: 0.03, y: 0.317, w: 0.94, h: 0.067 },
  },
  {
    source: require('../../../../assets/onboarding/lazada/step5-search-pick.webp'),
    label: '6 / 7 · Tap Save',
    focusX: 0.5,
    focusY: 0.92,
    zoom: 1.0,
    box: { x: 0.03, y: 0.932, w: 0.94, h: 0.052 },
  },
  {
    source: require('../../../../assets/onboarding/lazada/step6-saved.webp'),
    label: '7 / 7 · Hub address saved!',
    focusX: 0.5,
    focusY: 0.37,
    zoom: 1.0,
    box: { x: 0.03, y: 0.331, w: 0.94, h: 0.076 },
    isDone: true,
  },
];

export const LAZADA_RECEIPT_FRAMES: readonly WalkthroughFrame[] = [
  {
    source: require('../../../../assets/onboarding/lazada/receipt1-account.webp'),
    label: '1 / 5 · Tap To Receive',
    focusX: 0.5,
    focusY: 0.44,
    zoom: 1.05,
    box: { x: 0.41, y: 0.415, w: 0.18, h: 0.068 },
  },
  {
    source: require('../../../../assets/onboarding/lazada/receipt2-toreceive.webp'),
    label: '2 / 5 · Open your order',
    focusX: 0.5,
    focusY: 0.28,
    zoom: 1.0,
    box: { x: 0.03, y: 0.115, w: 0.94, h: 0.32 },
  },
  {
    source: require('../../../../assets/onboarding/lazada/receipt3-order-details.webp'),
    label: '3 / 5 · Tap Delivery Details',
    focusX: 0.5,
    focusY: 0.14,
    zoom: 1.08,
    box: { x: 0.06, y: 0.132, w: 0.34, h: 0.032 },
  },
  {
    source: require('../../../../assets/onboarding/lazada/receipt4-delivery-detail.webp'),
    label: '4 / 5 · Tracking number ready!',
    focusX: 0.5,
    focusY: 0.35,
    zoom: 1.05,
    box: { x: 0.03, y: 0.335, w: 0.94, h: 0.042 },
    isDone: true,
  },
  {
    source: require('../../../../assets/onboarding/lazada/receipt4-delivery-detail.webp'),
    label: '5 / 5 · Screenshot receipt',
    focusX: 0.5,
    focusY: 0.35,
    zoom: 0.78,
    box: { x: 0.03, y: 0.335, w: 0.94, h: 0.042 },
    isScreenshot: true,
  },
];

export const SHOPEE_RECEIPT_FRAMES: readonly WalkthroughFrame[] = [
  {
    source: require('../../../../assets/onboarding/shopee/receipt1-profile.webp'),
    label: '1 / 4 · Tap To Receive',
    focusX: 0.62,
    focusY: 0.37,
    zoom: 1.08,
    box: { x: 0.54, y: 0.335, w: 0.17, h: 0.068 },
  },
  {
    source: require('../../../../assets/onboarding/shopee/receipt2-toreceive.webp'),
    label: '2 / 4 · Open your order',
    focusX: 0.5,
    focusY: 0.71,
    zoom: 1.0,
    box: { x: 0.03, y: 0.585, w: 0.94, h: 0.255 },
  },
  {
    source: require('../../../../assets/onboarding/shopee/receipt3-details.webp'),
    label: '3 / 4 · Tracking number ready!',
    focusX: 0.5,
    focusY: 0.26,
    zoom: 1.05,
    box: { x: 0.03, y: 0.232, w: 0.94, h: 0.055 },
    isDone: true,
  },
  {
    source: require('../../../../assets/onboarding/shopee/receipt3-details.webp'),
    label: '4 / 4 · Screenshot receipt',
    focusX: 0.5,
    focusY: 0.36,
    zoom: 0.78,
    box: { x: 0.03, y: 0.232, w: 0.94, h: 0.055 },
    isScreenshot: true,
  },
];

const VIEW_W = Math.min(Dimensions.get('window').width - 40, 348);
const VIEW_H = 244;
const IMG_W = VIEW_W;
const IMG_H = Math.round(VIEW_W * (1019 / 480));

function computeCameraTransform(
  focusX: number,
  focusY: number,
  scale: number
) {
  const rawTx = VIEW_W / 2 - IMG_W / 2 - scale * (focusX * IMG_W - IMG_W / 2);
  const rawTy = VIEW_H / 2 - IMG_H / 2 - scale * (focusY * IMG_H - IMG_H / 2);

  if (scale < 1) {
    return {
      tx: (VIEW_W - IMG_W) / 2,
      ty: rawTy,
    };
  }

  const maxTx = (IMG_W * (scale - 1)) / 2;
  const minTx = VIEW_W - IMG_W - maxTx;
  const maxTy = (IMG_H * (scale - 1)) / 2;
  const minTy = VIEW_H - IMG_H - maxTy;

  return {
    tx: Math.max(minTx, Math.min(maxTx, rawTx)),
    ty: Math.max(minTy, Math.min(maxTy, rawTy)),
  };
}

function getTapCenter(frame: WalkthroughFrame) {
  return {
    x: (frame.box.x + frame.box.w * 0.55) * IMG_W,
    y: (frame.box.y + frame.box.h * 0.55) * IMG_H,
  };
}

function getFrameDurationMs(frame: WalkthroughFrame): number {
  if (frame.isScreenshot) return 2800;
  if (frame.isDone) return 2800;
  if (
    frame.isSearchTyping ||
    frame.isQuickFillTyping ||
    frame.isLazadaStreetTyping
  ) {
    return 3800;
  }
  return 3200;
}

export function ScreenshotWalkthrough({
  active,
  frames,
}: {
  readonly active: boolean;
  readonly frames: readonly WalkthroughFrame[];
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const firstFrame = frames[0];
  const firstCam = computeCameraTransform(
    firstFrame.focusX,
    firstFrame.focusY,
    firstFrame.zoom
  );
  const firstTap = getTapCenter(firstFrame);

  const camScale = useSharedValue(firstFrame.zoom);
  const camTx = useSharedValue(firstCam.tx);
  const camTy = useSharedValue(firstCam.ty);
  const handX = useSharedValue(firstTap.x - 10);
  const handY = useSharedValue(firstTap.y - 2);
  const handPress = useSharedValue(0);
  const rippleProg = useSharedValue(0);
  const loopProg = useSharedValue(0);
  const captureFlash = useSharedValue(0);
  const captureToast = useSharedValue(0);

  const totalLoopMs = frames.reduce(
    (sum, item) => sum + getFrameDurationMs(item),
    0
  );

  useEffect(() => {
    if (!active) {
      setStepIndex(0);
      return;
    }

    const current = frames[stepIndex] ?? frames[0];
    const timer = setTimeout(() => {
      setStepIndex((prev) => (prev + 1) % frames.length);
    }, getFrameDurationMs(current));

    return () => clearTimeout(timer);
  }, [active, stepIndex, frames]);

  useEffect(() => {
    if (!active) {
      loopProg.value = 0;
      return;
    }

    loopProg.value = 0;
    loopProg.value = withRepeat(
      withSequence(
        withTiming(1, { duration: totalLoopMs, easing: Easing.linear }),
        withTiming(0, { duration: 0 })
      ),
      -1,
      false
    );
  }, [active, totalLoopMs, loopProg]);

  useEffect(() => {
    const frame = frames[stepIndex] ?? frames[0];
    const cam = computeCameraTransform(frame.focusX, frame.focusY, frame.zoom);
    const tap = getTapCenter(frame);

    if (!active) {
      camScale.value = frame.zoom;
      camTx.value = cam.tx;
      camTy.value = cam.ty;
      handX.value = tap.x - 10;
      handY.value = tap.y - 2;
      handPress.value = 0;
      rippleProg.value = 0;
      captureFlash.value = 0;
      captureToast.value = 0;
      return;
    }

    if (frame.isScreenshot) {
      const zoomOutTiming = { duration: 680, easing: Easing.out(Easing.cubic) };
      camTx.value = withTiming(cam.tx, zoomOutTiming);
      camTy.value = withTiming(cam.ty, zoomOutTiming);
      camScale.value = withSequence(
        withTiming(frame.zoom, zoomOutTiming),
        withDelay(
          160,
          withTiming(frame.zoom * 0.95, {
            duration: 110,
            easing: Easing.out(Easing.quad),
          })
        ),
        withTiming(frame.zoom, { duration: 240, easing: Easing.out(Easing.quad) })
      );
      captureFlash.value = withSequence(
        withDelay(
          820,
          withTiming(0.88, { duration: 110, easing: Easing.out(Easing.quad) })
        ),
        withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })
      );
      captureToast.value = 0;
      captureToast.value = withDelay(
        960,
        withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) })
      );
      handPress.value = 0;
      rippleProg.value = 0;
      return;
    }

    const camTiming = { duration: 920, easing: Easing.inOut(Easing.cubic) };
    camTx.value = withTiming(cam.tx, camTiming);
    camTy.value = withTiming(cam.ty, camTiming);
    camScale.value = withTiming(frame.zoom, camTiming);
    captureFlash.value = 0;
    captureToast.value = 0;

    const handTiming = { duration: 860, easing: Easing.inOut(Easing.cubic) };
    handX.value = withTiming(tap.x - 10, handTiming);
    handY.value = withTiming(tap.y - 2, handTiming);

    handPress.value = 0;
    handPress.value = withDelay(
      950,
      withSequence(
        withTiming(1, { duration: 220, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 280, easing: Easing.out(Easing.quad) })
      )
    );

    rippleProg.value = 0;
    rippleProg.value = withDelay(
      1120,
      withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) })
    );
  }, [
    active,
    stepIndex,
    frames,
    camScale,
    camTx,
    camTy,
    handX,
    handY,
    handPress,
    rippleProg,
    captureFlash,
    captureToast,
  ]);

  const frame = frames[stepIndex] ?? frames[0];

  const cameraStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: camTx.value },
      { translateY: camTy.value },
      { scale: camScale.value },
    ],
  }));

  const highlightStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(handPress.value, [0, 1], [1, 0.96]) }],
  }));

  const handStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: handX.value },
      { translateY: handY.value + interpolate(handPress.value, [0, 1], [0, 2]) },
      { scale: interpolate(handPress.value, [0, 1], [1, 0.84]) },
      { rotate: `${interpolate(handPress.value, [0, 1], [0, -8])}deg` },
    ],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(rippleProg.value, [0, 0.2, 1], [0, 0.9, 0]),
    transform: [{ scale: interpolate(rippleProg.value, [0, 1], [0.4, 2.2]) }],
  }));

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${loopProg.value * 100}%`,
  }));

  const captureFlashStyle = useAnimatedStyle(() => ({
    opacity: captureFlash.value,
  }));

  const captureToastStyle = useAnimatedStyle(() => ({
    opacity: captureToast.value,
    transform: [
      { translateY: interpolate(captureToast.value, [0, 1], [6, 0]) },
    ],
  }));

  const boxLeft = frame.box.x * IMG_W;
  const boxTop = frame.box.y * IMG_H;
  const boxW = frame.box.w * IMG_W;
  const boxH = frame.box.h * IMG_H;
  const tap = getTapCenter(frame);

  return (
    <View style={styles.wrap}>
      <View style={styles.viewport}>
        <Animated.View style={[styles.canvas, cameraStyle]}>
          {frames.map((item, idx) => {
            const nextIndex = (stepIndex + 1) % frames.length;
            if (idx !== stepIndex && idx !== nextIndex) return null;
            return (
              <Image
                key={item.label}
                source={item.source}
                fadeDuration={0}
                style={[styles.image, { opacity: idx === stepIndex ? 1 : 0 }]}
                resizeMode="cover"
              />
            );
          })}

          {frame.isSearchTyping ? (
            <>
              <View
                pointerEvents="none"
                style={[
                  styles.searchInputMask,
                  {
                    left: IMG_W * 0.185,
                    top: IMG_H * 0.016,
                    width: IMG_W * 0.71,
                    height: IMG_H * 0.036,
                  },
                ]}
              >
                <TypingText
                  active={active}
                  text={SEARCH_QUERY}
                  placeholder="Search address..."
                  style={styles.searchTypingText}
                />
              </View>
              <View
                pointerEvents="none"
                style={[
                  styles.searchResultsMask,
                  {
                    top: IMG_H * 0.065,
                    width: IMG_W,
                    height: IMG_H * 0.24,
                  },
                ]}
              />
            </>
          ) : frame.isQuickFillTyping ? (
            <View
              pointerEvents="none"
              style={[
                styles.quickFillInputMask,
                {
                  left: IMG_W * 0.065,
                  top: IMG_H * 0.198,
                  width: IMG_W * 0.87,
                  height: IMG_H * 0.048,
                },
              ]}
            >
              <TypingText
                active={active}
                text={QUICKFILL_QUERY}
                placeholder="Paste or input the information..."
                style={styles.quickFillTypingText}
              />
            </View>
          ) : frame.isLazadaStreetTyping ? (
            <View
              pointerEvents="none"
              style={[
                styles.quickFillInputMask,
                {
                  left: IMG_W * 0.04,
                  top: IMG_H * 0.267,
                  width: IMG_W * 0.92,
                  height: IMG_H * 0.038,
                },
              ]}
            >
              <TypingText
                active={active}
                text={LAZADA_STREET_QUERY}
                placeholder="Street/Building Name"
                style={styles.quickFillTypingText}
              />
            </View>
          ) : null}

          {!frame.isScreenshot ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.highlightBox,
                frame.isDone && styles.highlightBoxDone,
                { left: boxLeft, top: boxTop, width: boxW, height: boxH },
                highlightStyle,
              ]}
            />
          ) : null}

          {!frame.isDone && !frame.isScreenshot ? (
            <>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.tapRipple,
                  { left: tap.x - 10, top: tap.y - 10 },
                  rippleStyle,
                ]}
              />
              <Animated.View
                pointerEvents="none"
                style={[styles.handAnchor, handStyle]}
              >
                <Pointer
                  size={22}
                  color="#0F172A"
                  fill="#FFFFFF"
                  strokeWidth={2.2}
                />
              </Animated.View>
            </>
          ) : frame.isDone ? (
            <View
              pointerEvents="none"
              style={[
                styles.savedCheckBadge,
                { left: boxLeft + boxW - 22, top: boxTop + 3 },
              ]}
            >
              <Check size={11} color="#FFFFFF" strokeWidth={3} />
            </View>
          ) : null}
        </Animated.View>

        <Animated.View
          pointerEvents="none"
          style={[styles.shutterFlash, captureFlashStyle]}
        />

        {frame.isScreenshot ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.screenshotToastWrap, captureToastStyle]}
          >
            <View style={styles.screenshotToast}>
              <Camera size={12} color="#FFFFFF" strokeWidth={2.3} />
              <Text style={styles.screenshotToastText}>Screenshotted</Text>
            </View>
          </Animated.View>
        ) : null}

        <View pointerEvents="none" style={styles.loopProgressTrack}>
          <Animated.View style={[styles.loopProgressFill, progressBarStyle]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewport: {
    width: VIEW_W,
    height: VIEW_H,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  canvas: {
    width: IMG_W,
    height: IMG_H,
    position: 'relative',
  },
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: IMG_W,
    height: IMG_H,
  },
  highlightBox: {
    position: 'absolute',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#215cd4',
    backgroundColor: 'rgba(33, 92, 212, 0.16)',
  },
  highlightBoxDone: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
  },
  tapRipple: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#215cd4',
    backgroundColor: 'rgba(33, 92, 212, 0.25)',
  },
  handAnchor: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  savedCheckBadge: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterFlash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FFFFFF',
  },
  screenshotToastWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 14,
    alignItems: 'center',
  },
  screenshotToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
  },
  screenshotToastText: {
    fontFamily: 'GoogleSans-Medium',
    fontSize: 11,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  loopProgressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3.5,
    backgroundColor: 'rgba(15, 23, 42, 0.14)',
  },
  loopProgressFill: {
    height: '100%',
    backgroundColor: '#215cd4',
  },
  searchInputMask: {
    position: 'absolute',
    backgroundColor: '#F1F2F4',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  searchTypingText: {
    fontFamily: 'GoogleSans-Regular',
    fontSize: 11.5,
    color: '#111827',
  },
  searchResultsMask: {
    position: 'absolute',
    left: 0,
    backgroundColor: '#FFFFFF',
  },
  quickFillInputMask: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  quickFillTypingText: {
    fontFamily: 'GoogleSans-Regular',
    fontSize: 10.5,
    lineHeight: 14,
    color: '#111827',
  },
});
