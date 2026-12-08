import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Image,
  Pressable,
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
import * as Clipboard from 'expo-clipboard';
import { Camera, Check, Copy, MapPin, Pointer } from 'lucide-react-native';
import { HUB_INFO } from '../../../constants/terminology';
import type { ShopAppId } from './types';

export type GuidedShopAppId = Exclude<ShopAppId, 'other'>;

const SHOP_LOGOS: Record<GuidedShopAppId, ImageSourcePropType> = {
  shopee: require('../../../../assets/images/shop-logos/shopee.png'),
  lazada: require('../../../../assets/images/shop-logos/lazada.png'),
  tiktok: require('../../../../assets/images/shop-logos/tiktok-shop.png'),
};

interface WalkthroughFrame {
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
  readonly isDone?: boolean;
  readonly isScreenshot?: boolean;
}

const SEARCH_QUERY = "Lily's Catering Hub, Yati, Liloan";

const TIKTOK_ADDRESS_FRAMES: readonly WalkthroughFrame[] = [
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

const TIKTOK_RECEIPT_FRAMES: readonly WalkthroughFrame[] = [
  {
    source: require('../../../../assets/onboarding/tiktok/step2-profile.webp'),
    label: '1 / 5 · Tap Your orders',
    focusX: 0.5,
    focusY: 0.24,
    zoom: 1.0,
    box: { x: 0.35, y: 0.276, w: 0.29, h: 0.04 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/receipt2-orders.webp'),
    label: '2 / 5 · Tap To receive',
    focusX: 0.5,
    focusY: 0.16,
    zoom: 1.0,
    box: { x: 0.41, y: 0.085, w: 0.18, h: 0.072 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/receipt3-toreceive.webp'),
    label: '3 / 5 · Open your order',
    focusX: 0.5,
    focusY: 0.24,
    zoom: 1.0,
    box: { x: 0.03, y: 0.118, w: 0.94, h: 0.252 },
  },
  {
    source: require('../../../../assets/onboarding/tiktok/receipt4-details-collapsed.webp'),
    label: '4 / 5 · Expand Total arrow',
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

const VIEW_W = Math.min(Dimensions.get('window').width - 40, 348);
const VIEW_H = 244;
const IMG_W = VIEW_W;
const IMG_H = Math.round(VIEW_W * (1019 / 480)); // Matches 480x1019 aspect ratio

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

function TapHandIcon() {
  return (
    <Pointer
      size={22}
      color="#0F172A"
      fill="#FFFFFF"
      strokeWidth={2.2}
    />
  );
}

function getFrameDurationMs(frame: WalkthroughFrame): number {
  if (frame.isScreenshot) return 2800;
  if (frame.isDone) return 2800;
  if (frame.isSearchTyping) return 3800;
  return 3200;
}

function ScreenshotWalkthroughPhone({
  active,
  frames,
}: {
  readonly active: boolean;
  readonly frames: readonly WalkthroughFrame[];
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const firstFrame = frames[0];
  const firstCam = computeCameraTransform(
    firstFrame.focusX,
    firstFrame.focusY,
    firstFrame.zoom
  );
  const firstTap = getTapCenter(firstFrame);

  // Persistent camera & hand shared values for one continuous shot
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

  // Advance step timer
  useEffect(() => {
    if (!active) {
      setStepIndex(0);
      return;
    }

    const current = frames[stepIndex] ?? frames[0];
    const delayMs = getFrameDurationMs(current);
    const timer = setTimeout(() => {
      setStepIndex((prev) => (prev + 1) % frames.length);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [active, stepIndex, frames]);

  // Continuous YouTube-style loop progress bar across the full sequence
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

  // Typing animation for the search-bar step (starts right after hand taps)
  useEffect(() => {
    const current = frames[stepIndex];
    if (!active || !current?.isSearchTyping) {
      setTypedChars(0);
      return;
    }

    setTypedChars(0);
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const startTimer = setTimeout(() => {
      intervalId = setInterval(() => {
        setTypedChars((prev) => {
          if (prev >= SEARCH_QUERY.length) {
            if (intervalId) clearInterval(intervalId);
            return prev;
          }
          return prev + 1;
        });
      }, 55);
    }, 1250);

    return () => {
      clearTimeout(startTimer);
      if (intervalId) clearInterval(intervalId);
    };
  }, [active, stepIndex, frames]);

  // Continuous camera pan/zoom + hand glide + tap press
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
          withTiming(frame.zoom * 0.95, { duration: 110, easing: Easing.out(Easing.quad) })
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
    <View style={styles.walkthroughWrap}>
      <View style={styles.walkthroughViewport}>
        <Animated.View style={[styles.walkthroughCanvas, cameraStyle]}>
          {/* Pre-mounted frames for zero-flicker continuous cuts */}
          {frames.map((item, idx) => (
            <Image
              key={item.label}
              source={item.source}
              fadeDuration={0}
              style={[
                styles.walkthroughImage,
                { opacity: idx === stepIndex ? 1 : 0 },
              ]}
              resizeMode="cover"
            />
          ))}

          {/* Typing overlay for search step: hides pre-filled query & results while typing */}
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
                <Text numberOfLines={1} style={styles.searchTypingText}>
                  {typedChars === 0
                    ? 'Search address...'
                    : `${SEARCH_QUERY.slice(0, typedChars)}|`}
                </Text>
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
          ) : null}

          {/* Highlight box around target button / text */}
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

          {/* Tap ripple + continuous gliding hand */}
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
                <TapHandIcon />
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

        {/* Screenshot shutter flash overlay */}
        <Animated.View
          pointerEvents="none"
          style={[styles.shutterFlash, captureFlashStyle]}
        />

        {/* Subtle "Screenshotted" indicator after shutter flash */}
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

        {/* YouTube-style primary blue loop progress bar */}
        <View pointerEvents="none" style={styles.loopProgressTrack}>
          <Animated.View style={[styles.loopProgressFill, progressBarStyle]} />
        </View>
      </View>
    </View>
  );
}

export interface GuidedAppConfig {
  readonly id: GuidedShopAppId;
  readonly label: string;
  readonly accentColor: string;
  readonly sampleTracking: string;
  readonly introDescription: string;
  readonly addressTip: string;
  readonly receiptTip: string;
}

export const GUIDED_APP_CONFIG: Record<GuidedShopAppId, GuidedAppConfig> = {
  shopee: {
    id: 'shopee',
    label: 'Shopee',
    accentColor: '#EE4D2D',
    sampleTracking: 'SPXPH0482910',
    introDescription:
      'Two quick steps so your Shopee orders land smoothly at ParcelHub.',
    addressTip:
      'Set our hub as your delivery address so we can receive your orders.',
    receiptTip:
      'Expand Shipping Info so the tracking number shows, then screenshot.',
  },
  lazada: {
    id: 'lazada',
    label: 'Lazada',
    accentColor: '#0F146D',
    sampleTracking: 'LEXPH9031842',
    introDescription:
      'Two quick steps so your Lazada orders land smoothly at ParcelHub.',
    addressTip:
      'Set our hub as your delivery address so we can receive your orders.',
    receiptTip:
      'Expand the shipping arrow so the tracking number shows, then screenshot.',
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok Shop',
    accentColor: '#111827',
    sampleTracking: 'JNT772019485',
    introDescription:
      'Two quick steps so your TikTok Shop orders land smoothly at ParcelHub.',
    addressTip:
      'Set our hub as your delivery address so we can receive your orders.',
    receiptTip:
      'Tap the Total arrow to reveal the tracking number, then screenshot.',
  },
};

export function extractGuidedShopApps(
  selectedApps: readonly ShopAppId[]
): GuidedShopAppId[] {
  return selectedApps.filter(
    (app): app is GuidedShopAppId => app !== 'other'
  );
}

export function AppSwitcherPills({
  guidedApps,
  activeApp,
  onBrand = false,
  onSelectApp,
}: {
  readonly guidedApps: readonly GuidedShopAppId[];
  readonly activeApp: GuidedShopAppId;
  readonly onBrand?: boolean;
  readonly onSelectApp: (app: GuidedShopAppId) => void;
}) {
  if (guidedApps.length <= 1) return null;

  return (
    <View style={styles.appPillsRow}>
      {guidedApps.map((appId) => {
        const item = GUIDED_APP_CONFIG[appId];
        const isActive = appId === activeApp;
        return (
          <Pressable
            key={appId}
            onPress={() => onSelectApp(appId)}
            hitSlop={4}
          >
            {({ pressed }) => (
              <View
                style={[
                  styles.appPill,
                  onBrand && styles.appPillOnBrand,
                  isActive &&
                    (onBrand
                      ? styles.appPillOnBrandActive
                      : {
                          backgroundColor: '#FFFFFF',
                          borderColor: item.accentColor,
                        }),
                  pressed && !isActive && styles.pressedSoft,
                ]}
              >
                <Text
                  style={[
                    styles.appPillText,
                    onBrand && styles.appPillTextOnBrand,
                    isActive && {
                      color: item.accentColor,
                      fontFamily: 'GoogleSans-Bold',
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Brand hero intro scene for Slide 0 of SetupCarousel:
 * Floating white logo badge with subtle pulsing halo rings, matching WelcomeHeroScene.
 */
export function SetupHeroScene({
  active,
  config,
}: {
  readonly active: boolean;
  readonly config: GuidedAppConfig;
}) {
  const floatVal = useSharedValue(0);
  const pulseVal = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      floatVal.value = 0;
      pulseVal.value = 0;
      return;
    }

    floatVal.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    pulseVal.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 0 })
      ),
      -1,
      false
    );
  }, [active, floatVal, pulseVal]);

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(floatVal.value, [0, 1], [0, -8]) },
      { scale: interpolate(floatVal.value, [0, 0.5, 1], [1, 1.02, 1]) },
    ],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulseVal.value, [0, 0.2, 1], [0, 0.35, 0]),
    transform: [{ scale: interpolate(pulseVal.value, [0, 1], [0.88, 1.38]) }],
  }));

  return (
    <View style={styles.sceneCanvas}>
      <Animated.View style={[styles.heroPulseRing, ringStyle]} />
      <Animated.View style={[styles.heroLogoCard, badgeStyle]}>
        <Image
          source={SHOP_LOGOS[config.id]}
          style={styles.heroLogoImage}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}

export function CopyHubAddressAction() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(`${HUB_INFO.name}, ${HUB_INFO.address}`);
      setCopied(true);
    } catch {
      // Clipboard write failed silently.
    }
  };

  return (
    <Pressable
      onPress={handleCopy}
      hitSlop={8}
      accessibilityLabel="Copy ParcelHub address"
      style={styles.copyActionWrap}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.copyActionPill,
            copied && styles.copyActionPillCopied,
            pressed && styles.pressedSoft,
          ]}
        >
          {copied ? (
            <Check size={14} color="#059669" strokeWidth={2.6} />
          ) : (
            <Copy size={14} color="#215cd4" strokeWidth={2.3} />
          )}
          <Text
            style={[
              styles.copyActionText,
              copied && styles.copyActionTextCopied,
            ]}
          >
            {copied ? 'Hub address copied' : 'Copy hub address'}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * Flat Kurzgesagt-style Reanimated scene:
 * Phone mockup in the selected shop app's accent color with ParcelHub's pin
 * dropping into the delivery address slot.
 */
export function HubAddressScene({
  active,
  config,
}: {
  readonly active: boolean;
  readonly config: GuidedAppConfig;
}) {
  const floatVal = useSharedValue(0);
  const pasteVal = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      floatVal.value = 0;
      pasteVal.value = 0;
      return;
    }

    floatVal.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    pasteVal.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 100 }),
        withDelay(
          250,
          withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) })
        ),
        withDelay(1800, withTiming(0, { duration: 400 }))
      ),
      -1,
      false
    );
  }, [active, floatVal, pasteVal]);

  const phoneStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(floatVal.value, [0, 1], [0, -5]) }],
  }));

  const cardSnapStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pasteVal.value, [0, 0.35, 1], [0.25, 1, 1]),
    transform: [
      { translateY: interpolate(pasteVal.value, [0, 1], [-10, 0]) },
      { scale: interpolate(pasteVal.value, [0, 0.7, 1], [0.94, 1.02, 1]) },
    ],
  }));

  const checkBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pasteVal.value, [0.55, 1], [0, 1]),
    transform: [
      { scale: interpolate(pasteVal.value, [0.55, 0.85, 1], [0.4, 1.15, 1]) },
    ],
  }));

  return (
    <View style={styles.sceneCanvas}>
      {config.id === 'tiktok' ? (
        <ScreenshotWalkthroughPhone
          active={active}
          frames={TIKTOK_ADDRESS_FRAMES}
        />
      ) : (
        <Animated.View style={[styles.phoneShell, phoneStyle]}>
          {/* App Header Bar */}
          <View
            style={[
              styles.phoneHeader,
              { backgroundColor: config.accentColor },
            ]}
          >
            <View style={styles.phoneHeaderDot} />
            <Text style={styles.phoneHeaderLabel}>{config.label}</Text>
          </View>

          {/* Address Slot */}
          <View style={styles.phoneBody}>
            <Text style={styles.slotCaption}>DELIVERY ADDRESS</Text>

            <Animated.View style={[styles.addressSlot, cardSnapStyle]}>
              <View style={styles.slotPin}>
                <MapPin size={14} color="#215cd4" strokeWidth={2.5} />
              </View>
              <View style={styles.slotLines}>
                <Text numberOfLines={1} style={styles.slotTitle}>
                  {HUB_INFO.name}
                </Text>
                <Text numberOfLines={1} style={styles.slotSub}>
                  {HUB_INFO.address}
                </Text>
              </View>
              <Animated.View style={[styles.slotCheck, checkBadgeStyle]}>
                <Check size={10} color="#FFFFFF" strokeWidth={3} />
              </Animated.View>
            </Animated.View>

            <View style={styles.skeletonBarWide} />
            <View style={styles.skeletonBarShort} />
          </View>
        </Animated.View>
      )}
    </View>
  );
}

/**
 * Flat Kurzgesagt-style Reanimated scene:
 * Phone mockup showing order card expanding to reveal the tracking number bar,
 * followed by a crisp screenshot viewfinder + shutter flash.
 */
export function ReceiptGuideScene({
  active,
  config,
}: {
  readonly active: boolean;
  readonly config: GuidedAppConfig;
}) {
  const expandVal = useSharedValue(0);
  const flashVal = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      expandVal.value = 0;
      flashVal.value = 0;
      return;
    }

    expandVal.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 150 }),
        withDelay(
          350,
          withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) })
        ),
        withDelay(1900, withTiming(0, { duration: 350 }))
      ),
      -1,
      false
    );

    flashVal.value = withRepeat(
      withSequence(
        withDelay(
          1350,
          withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) })
        ),
        withTiming(0, { duration: 380, easing: Easing.out(Easing.quad) }),
        withDelay(1380, withTiming(0, { duration: 0 }))
      ),
      -1,
      false
    );
  }, [active, expandVal, flashVal]);

  const trackingRowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expandVal.value, [0, 0.4, 1], [0, 0.8, 1]),
    transform: [
      { translateY: interpolate(expandVal.value, [0, 1], [-8, 0]) },
      { scaleY: interpolate(expandVal.value, [0, 1], [0.7, 1]) },
    ],
  }));

  const flashOverlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(flashVal.value, [0, 1], [0, 0.72]),
  }));

  const frameStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expandVal.value, [0.5, 1], [0.35, 1]),
    transform: [
      { scale: interpolate(flashVal.value, [0, 1], [1, 0.94]) },
    ],
  }));

  return (
    <View style={styles.sceneCanvas}>
      {config.id === 'tiktok' ? (
        <ScreenshotWalkthroughPhone
          active={active}
          frames={TIKTOK_RECEIPT_FRAMES}
        />
      ) : (
        <Animated.View style={[styles.viewfinderWrap, frameStyle]}>
          {/* Viewfinder corner brackets */}
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />

          <View style={styles.phoneShellCompact}>
            <View
              style={[styles.phoneHeader, { backgroundColor: config.accentColor }]}
            >
              <View style={styles.phoneHeaderDot} />
              <Text style={styles.phoneHeaderLabel}>{config.label}</Text>
            </View>

            <View style={styles.phoneBody}>
              <View style={styles.orderRow}>
                <View style={styles.orderThumb} />
                <View style={styles.orderLines}>
                  <View style={styles.skeletonBarWide} />
                  <View style={styles.skeletonBarShort} />
                </View>
              </View>

              <Animated.View style={[styles.trackingBox, trackingRowStyle]}>
                <Text style={styles.trackingLabel}>TRACKING #</Text>
                <Text style={styles.trackingCode}>{config.sampleTracking}</Text>
              </Animated.View>
            </View>

            <Animated.View
              pointerEvents="none"
              style={[styles.shutterFlash, flashOverlayStyle]}
            />
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  appPillsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  appPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: 'transparent',
  },
  appPillOnBrand: {
    borderColor: 'rgba(255, 255, 255, 0.32)',
  },
  appPillOnBrandActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  appPillText: {
    fontFamily: 'GoogleSans-Medium',
    fontSize: 12.5,
    color: '#64748B',
  },
  appPillTextOnBrand: {
    color: 'rgba(255, 255, 255, 0.86)',
  },
  heroPulseRing: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.65)',
  },
  heroLogoCard: {
    width: 148,
    height: 148,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 10,
  },
  heroLogoImage: {
    width: '100%',
    height: 54,
  },
  sceneCanvas: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneShell: {
    width: 176,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#1E293B',
    overflow: 'hidden',
  },
  phoneShellCompact: {
    width: 172,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#1E293B',
    overflow: 'hidden',
  },
  phoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  phoneHeaderDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  phoneHeaderLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11,
    color: '#FFFFFF',
  },
  phoneBody: {
    padding: 12,
    gap: 8,
  },
  slotCaption: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 8.5,
    letterSpacing: 0.9,
    color: '#94A3B8',
  },
  addressSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    padding: 8,
    borderWidth: 1.5,
    borderColor: '#93C5FD',
  },
  slotPin: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotLines: {
    flex: 1,
  },
  slotTitle: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 10,
    color: '#0F172A',
  },
  slotSub: {
    fontFamily: 'GoogleSans-Regular',
    fontSize: 8.5,
    color: '#64748B',
  },
  slotCheck: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonBarWide: {
    height: 7,
    width: '82%',
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  skeletonBarShort: {
    height: 7,
    width: '54%',
    borderRadius: 4,
    backgroundColor: '#F1F5F9',
  },
  copyActionWrap: {
    marginTop: 18,
  },
  copyActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(33, 92, 212, 0.09)',
  },
  copyActionPillCopied: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  copyActionText: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 13,
    color: '#215cd4',
  },
  copyActionTextCopied: {
    color: '#059669',
  },
  viewfinderWrap: {
    padding: 12,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderColor: '#215cd4',
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 6,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderThumb: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#FDE68A',
  },
  orderLines: {
    flex: 1,
    gap: 5,
  },
  trackingBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: '#215cd4',
  },
  trackingLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 8,
    letterSpacing: 0.9,
    color: '#215cd4',
  },
  trackingCode: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11.5,
    color: '#0F172A',
    marginTop: 2,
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
  pressedSoft: {
    opacity: 0.72,
  },
  walkthroughWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  walkthroughViewport: {
    width: VIEW_W,
    height: VIEW_H,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  walkthroughCanvas: {
    width: IMG_W,
    height: IMG_H,
    position: 'relative',
  },
  walkthroughImage: {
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
});
