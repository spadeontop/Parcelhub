import React, {
  ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  BackHandler,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { MOTION_EASING } from '../common/motion';
import { SpotlightCalloutCard } from './SpotlightCalloutCard';
import { SpotlightStep, SpotlightTargetRect } from './types';

const SCRIM_HEX = '#0f172a';
const SCRIM_TARGET_OPACITY = 0.82;
const FOCUS_EASING = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Static 200x200 feathered radial spotlight tile rasterized ONCE (never redrawn per frame).
 * - Inner 0%..31% radius: 100% transparent core
 * - 31%..88% radius: continuous pixel-smooth radial feather (zero banding)
 * - 88%..100% radius: 100% solid SCRIM_HEX seam margin overlapped by 4 solid curtains
 *   inside one `needsOffscreenAlphaCompositing` layer so opacity applies uniformly once.
 */
const BASE_TILE_SIZE = 200;
const BASE_HALF = BASE_TILE_SIZE / 2; // 100
const CIRCLE_CLEAR_RADIUS = BASE_HALF * 0.31; // 31.0
const ELLIPSE_CLEAR_RADIUS = BASE_HALF * 0.54; // 54.0
const CURTAIN_ANCHOR_HALF = BASE_HALF * 0.93; // 93.0 (safely inside 88%..100% solid ring)
const RECT_FEATHER = 30; // Crisp 30px soft feather around rectangular cards
const RECT_EDGE_UNIT = 100; // Base unit scaled smoothly along card width/height on GPU

const StaticFeatheredTile = React.memo(() => (
  <Svg width={BASE_TILE_SIZE} height={BASE_TILE_SIZE} viewBox="0 0 200 200">
    <Defs>
      <RadialGradient
        id="parcelhubSpotlightFeather"
        cx="50%"
        cy="50%"
        r="50%"
        fx="50%"
        fy="50%"
      >
        <Stop offset="0%" stopColor={SCRIM_HEX} stopOpacity="0" />
        <Stop offset="31%" stopColor={SCRIM_HEX} stopOpacity="0" />
        <Stop offset="42%" stopColor={SCRIM_HEX} stopOpacity="0.06" />
        <Stop offset="53%" stopColor={SCRIM_HEX} stopOpacity="0.22" />
        <Stop offset="65%" stopColor={SCRIM_HEX} stopOpacity="0.48" />
        <Stop offset="76%" stopColor={SCRIM_HEX} stopOpacity="0.76" />
        <Stop offset="84%" stopColor={SCRIM_HEX} stopOpacity="0.94" />
        <Stop offset="88%" stopColor={SCRIM_HEX} stopOpacity="1" />
        <Stop offset="100%" stopColor={SCRIM_HEX} stopOpacity="1" />
      </RadialGradient>
    </Defs>
    <Rect
      x="0"
      y="0"
      width={BASE_TILE_SIZE}
      height={BASE_TILE_SIZE}
      fill="url(#parcelhubSpotlightFeather)"
    />
  </Svg>
));

/**
 * Static 100x30 / 30x100 linear feather strips & 30x30 corner radial tiles for
 * rectangular card spotlights (`shape: 'rect'`). Rasterized ONCE, animated purely on GPU.
 */
const RectFeatherEdgeTop = React.memo(() => (
  <Svg width={RECT_EDGE_UNIT} height={RECT_FEATHER} viewBox={`0 0 ${RECT_EDGE_UNIT} ${RECT_FEATHER}`}>
    <Defs>
      <LinearGradient id="rectFeatherTop" x1="0%" y1="100%" x2="0%" y2="0%">
        <Stop offset="0%" stopColor={SCRIM_HEX} stopOpacity="0" />
        <Stop offset="25%" stopColor={SCRIM_HEX} stopOpacity="0.12" />
        <Stop offset="58%" stopColor={SCRIM_HEX} stopOpacity="0.56" />
        <Stop offset="85%" stopColor={SCRIM_HEX} stopOpacity="0.92" />
        <Stop offset="100%" stopColor={SCRIM_HEX} stopOpacity="1" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width={RECT_EDGE_UNIT} height={RECT_FEATHER} fill="url(#rectFeatherTop)" />
  </Svg>
));

const RectFeatherEdgeBottom = React.memo(() => (
  <Svg width={RECT_EDGE_UNIT} height={RECT_FEATHER} viewBox={`0 0 ${RECT_EDGE_UNIT} ${RECT_FEATHER}`}>
    <Defs>
      <LinearGradient id="rectFeatherBottom" x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor={SCRIM_HEX} stopOpacity="0" />
        <Stop offset="25%" stopColor={SCRIM_HEX} stopOpacity="0.12" />
        <Stop offset="58%" stopColor={SCRIM_HEX} stopOpacity="0.56" />
        <Stop offset="85%" stopColor={SCRIM_HEX} stopOpacity="0.92" />
        <Stop offset="100%" stopColor={SCRIM_HEX} stopOpacity="1" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width={RECT_EDGE_UNIT} height={RECT_FEATHER} fill="url(#rectFeatherBottom)" />
  </Svg>
));

const RectFeatherEdgeLeft = React.memo(() => (
  <Svg width={RECT_FEATHER} height={RECT_EDGE_UNIT} viewBox={`0 0 ${RECT_FEATHER} ${RECT_EDGE_UNIT}`}>
    <Defs>
      <LinearGradient id="rectFeatherLeft" x1="100%" y1="0%" x2="0%" y2="0%">
        <Stop offset="0%" stopColor={SCRIM_HEX} stopOpacity="0" />
        <Stop offset="25%" stopColor={SCRIM_HEX} stopOpacity="0.12" />
        <Stop offset="58%" stopColor={SCRIM_HEX} stopOpacity="0.56" />
        <Stop offset="85%" stopColor={SCRIM_HEX} stopOpacity="0.92" />
        <Stop offset="100%" stopColor={SCRIM_HEX} stopOpacity="1" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width={RECT_FEATHER} height={RECT_EDGE_UNIT} fill="url(#rectFeatherLeft)" />
  </Svg>
));

const RectFeatherEdgeRight = React.memo(() => (
  <Svg width={RECT_FEATHER} height={RECT_EDGE_UNIT} viewBox={`0 0 ${RECT_FEATHER} ${RECT_EDGE_UNIT}`}>
    <Defs>
      <LinearGradient id="rectFeatherRight" x1="0%" y1="0%" x2="100%" y2="0%">
        <Stop offset="0%" stopColor={SCRIM_HEX} stopOpacity="0" />
        <Stop offset="25%" stopColor={SCRIM_HEX} stopOpacity="0.12" />
        <Stop offset="58%" stopColor={SCRIM_HEX} stopOpacity="0.56" />
        <Stop offset="85%" stopColor={SCRIM_HEX} stopOpacity="0.92" />
        <Stop offset="100%" stopColor={SCRIM_HEX} stopOpacity="1" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width={RECT_FEATHER} height={RECT_EDGE_UNIT} fill="url(#rectFeatherRight)" />
  </Svg>
));

const RectFeatherCorner = React.memo<{
  id: string;
  cx: string;
  cy: string;
}>(({ id, cx, cy }) => (
  <Svg width={RECT_FEATHER} height={RECT_FEATHER} viewBox={`0 0 ${RECT_FEATHER} ${RECT_FEATHER}`}>
    <Defs>
      <RadialGradient id={id} cx={cx} cy={cy} r="100%" fx={cx} fy={cy}>
        <Stop offset="0%" stopColor={SCRIM_HEX} stopOpacity="0" />
        <Stop offset="25%" stopColor={SCRIM_HEX} stopOpacity="0.12" />
        <Stop offset="58%" stopColor={SCRIM_HEX} stopOpacity="0.56" />
        <Stop offset="85%" stopColor={SCRIM_HEX} stopOpacity="0.92" />
        <Stop offset="100%" stopColor={SCRIM_HEX} stopOpacity="1" />
      </RadialGradient>
    </Defs>
    <Rect x="0" y="0" width={RECT_FEATHER} height={RECT_FEATHER} fill={`url(#${id})`} />
  </Svg>
));

interface AnimatedSpotlightOverlayProps {
  visible: boolean;
  targetRect: SpotlightTargetRect | null;
  step: SpotlightStep | null;
  stepIndex?: number;
  totalSteps?: number;
  onDismiss: () => void;
  onPrev?: () => void;
  onNext?: () => void;
}

export const AnimatedSpotlightOverlay: React.FC<AnimatedSpotlightOverlayProps> = ({
  visible,
  targetRect,
  step,
  stepIndex = 0,
  totalSteps = 1,
  onDismiss,
  onPrev,
  onNext,
}) => {
  const windowDims = useWindowDimensions();
  const overlayRef = useRef<ComponentRef<typeof View>>(null);
  const [overlayBox, setOverlayBox] = useState({
    x: 0,
    y: 0,
    width: windowDims.width,
    height: windowDims.height,
  });
  const [hasMeasuredOverlay, setHasMeasuredOverlay] = useState(false);
  const [isRendered, setIsRendered] = useState(false);
  const isClosingRef = useRef(false);
  const wasVisibleRef = useRef(false);
  const lastStepIdRef = useRef<string | null>(null);
  const lastGroupRef = useRef<string | null>(null);
  const lastTargetRef = useRef<{
    cx: number;
    cy: number;
    scaleX: number;
    scaleY: number;
  } | null>(null);

  // Keep a snapshot of the last active step/rect so exit animations render smoothly.
  const activeStepRef = useRef<SpotlightStep | null>(step);
  const activeRectRef = useRef<SpotlightTargetRect | null>(targetRect);
  if (step) activeStepRef.current = step;
  if (targetRect) activeRectRef.current = targetRect;

  const displayStep = step ?? activeStepRef.current;
  const displayRect = targetRect ?? activeRectRef.current;

  const canvasWidth = overlayBox.width || windowDims.width;
  const canvasHeight = overlayBox.height || windowDims.height;

  const isRect = displayStep?.shape === 'rect';
  const isEllipse = displayStep?.shape === 'ellipse';
  const padding = displayStep?.padding ?? (isRect ? 4 : isEllipse ? 10 : 4);

  const targetRadiusX = displayRect
    ? isRect || isEllipse
      ? displayRect.width / 2 + padding
      : Math.max(displayRect.width, displayRect.height) / 2 + padding
    : 32;
  const targetRadiusY = displayRect
    ? isRect || isEllipse
      ? displayRect.height / 2 + padding
      : Math.max(displayRect.width, displayRect.height) / 2 + padding
    : 32;

  const clearRefRadius = isEllipse ? ELLIPSE_CLEAR_RADIUS : CIRCLE_CLEAR_RADIUS;
  const targetScaleX = isRect
    ? targetRadiusX / (RECT_EDGE_UNIT / 2)
    : targetRadiusX / clearRefRadius;
  const targetScaleY = isRect
    ? targetRadiusY / (RECT_EDGE_UNIT / 2)
    : targetRadiusY / clearRefRadius;

  const startRadius = Math.min(
    Math.max(canvasWidth, canvasHeight) * (displayStep?.startRadiusFactor ?? 0.36),
    310
  );
  const startScaleX = isRect
    ? targetScaleX * 1.32
    : Math.max(targetScaleX * 2.2, startRadius / BASE_HALF);
  const startScaleY = isRect
    ? targetScaleY * 1.32
    : Math.max(targetScaleY * 2.2, startRadius / BASE_HALF);

  // Exact same-window delta: eliminates Android status-bar / safe-area vertical offset.
  const localCx = displayRect
    ? displayRect.x - overlayBox.x + displayRect.width / 2
    : canvasWidth - 48;
  const localCy = displayRect
    ? displayRect.y - overlayBox.y + displayRect.height / 2
    : canvasHeight - 116;

  // Snapshot latest layout metrics in a ref so onLayout updates never cancel active animations.
  const metricsRef = useRef({
    localCx,
    localCy,
    startScaleX,
    startScaleY,
    targetScaleX,
    targetScaleY,
  });
  metricsRef.current = {
    localCx,
    localCy,
    startScaleX,
    startScaleY,
    targetScaleX,
    targetScaleY,
  };

  // Shared animation values (100% GPU compositor transforms + opacity)
  const backdropOpacity = useSharedValue(0);
  const focusCx = useSharedValue(localCx);
  const focusCy = useSharedValue(localCy);
  const tileScaleX = useSharedValue(startScaleX);
  const tileScaleY = useSharedValue(startScaleY);
  const cardProgress = useSharedValue(0);

  const handleOverlayLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      overlayRef.current?.measureInWindow((wx, wy) => {
        const nextX = Number.isFinite(wx) ? wx : 0;
        const nextY = Number.isFinite(wy) ? wy : 0;
        setOverlayBox((prev) =>
          prev.x === nextX &&
          prev.y === nextY &&
          prev.width === width &&
          prev.height === height
            ? prev
            : { x: nextX, y: nextY, width, height }
        );
        setHasMeasuredOverlay(true);
      });
    },
    []
  );

  // Sync overlayBox correction into focusCx/focusCy once measured on initial mount
  useEffect(() => {
    if (!hasMeasuredOverlay || !visible || isClosingRef.current) return;
    focusCx.value = localCx;
    focusCy.value = localCy;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMeasuredOverlay]);

  useEffect(() => {
    if (visible && targetRect && step) {
      const {
        localCx: nextCx,
        localCy: nextCy,
        startScaleX: initStartX,
        startScaleY: initStartY,
        targetScaleX: nextScaleX,
        targetScaleY: nextScaleY,
      } = metricsRef.current;

      const isInitialOpen = !wasVisibleRef.current;
      const isStepChange =
        wasVisibleRef.current && lastStepIdRef.current !== step.id;

      if (!isInitialOpen && !isStepChange) {
        return;
      }

      const prevTarget = lastTargetRef.current;
      const isSameGroup =
        !isInitialOpen &&
        Boolean(step.sameTargetGroup) &&
        lastGroupRef.current === step.sameTargetGroup;
      const isSameTarget =
        isSameGroup ||
        (!isInitialOpen &&
          prevTarget !== null &&
          Math.abs(nextCx - prevTarget.cx) < 6 &&
          Math.abs(nextCy - prevTarget.cy) < 6 &&
          Math.abs(nextScaleX - prevTarget.scaleX) < 0.1 &&
          Math.abs(nextScaleY - prevTarget.scaleY) < 0.1);

      wasVisibleRef.current = true;
      lastStepIdRef.current = step.id;
      lastGroupRef.current = step.sameTargetGroup ?? null;
      lastTargetRef.current = {
        cx: nextCx,
        cy: nextCy,
        scaleX: nextScaleX,
        scaleY: nextScaleY,
      };
      isClosingRef.current = false;
      setIsRendered(true);

      // Same target card (e.g. Bad -> Good screenshot step): keep bubble steady,
      // but smoothly ease spotlight size/position if the underlying card resized.
      if (isSameTarget) {
        focusCx.value = withTiming(nextCx, { duration: 240, easing: FOCUS_EASING });
        focusCy.value = withTiming(nextCy, { duration: 240, easing: FOCUS_EASING });
        tileScaleX.value = withTiming(nextScaleX, {
          duration: 240,
          easing: FOCUS_EASING,
        });
        tileScaleY.value = withTiming(nextScaleY, {
          duration: 240,
          easing: FOCUS_EASING,
        });
        return;
      }

      cancelAnimation(tileScaleX);
      cancelAnimation(tileScaleY);
      cancelAnimation(focusCx);
      cancelAnimation(focusCy);
      cancelAnimation(cardProgress);

      if (isInitialOpen) {
        cancelAnimation(backdropOpacity);
        backdropOpacity.value = 0;
        focusCx.value = nextCx;
        focusCy.value = nextCy;
        tileScaleX.value = initStartX;
        tileScaleY.value = initStartY;
        cardProgress.value = 0;

        // 1. Fade in darkened backdrop smoothly
        backdropOpacity.value = withTiming(1, {
          duration: 260,
          easing: MOTION_EASING.easeOut,
        });

        // 2. Contract wide feathered beam smoothly onto target, then soft breath
        tileScaleX.value = withSequence(
          withDelay(
            40,
            withTiming(nextScaleX, {
              duration: 620,
              easing: FOCUS_EASING,
            })
          ),
          withRepeat(
            withSequence(
              withTiming(nextScaleX * 1.045, {
                duration: 1400,
                easing: MOTION_EASING.easeInOut,
              }),
              withTiming(nextScaleX, {
                duration: 1400,
                easing: MOTION_EASING.easeInOut,
              })
            ),
            -1,
            false
          )
        );

        tileScaleY.value = withSequence(
          withDelay(
            40,
            withTiming(nextScaleY, {
              duration: 620,
              easing: FOCUS_EASING,
            })
          ),
          withRepeat(
            withSequence(
              withTiming(nextScaleY * 1.045, {
                duration: 1400,
                easing: MOTION_EASING.easeInOut,
              }),
              withTiming(nextScaleY, {
                duration: 1400,
                easing: MOTION_EASING.easeInOut,
              })
            ),
            -1,
            false
          )
        );

        // 3. Reveal speech bubble cleanly as the spotlight locks on
        cardProgress.value = withDelay(
          460,
          withTiming(1, {
            duration: 280,
            easing: MOTION_EASING.standard,
          })
        );
      } else {
        // Smooth step-to-step glide: keep backdrop steady, glide beam & morph shape
        cardProgress.value = 0;

        focusCx.value = withTiming(nextCx, {
          duration: 420,
          easing: FOCUS_EASING,
        });
        focusCy.value = withTiming(nextCy, {
          duration: 420,
          easing: FOCUS_EASING,
        });

        tileScaleX.value = withSequence(
          withTiming(nextScaleX, {
            duration: 420,
            easing: FOCUS_EASING,
          }),
          withRepeat(
            withSequence(
              withTiming(nextScaleX * 1.045, {
                duration: 1400,
                easing: MOTION_EASING.easeInOut,
              }),
              withTiming(nextScaleX, {
                duration: 1400,
                easing: MOTION_EASING.easeInOut,
              })
            ),
            -1,
            false
          )
        );

        tileScaleY.value = withSequence(
          withTiming(nextScaleY, {
            duration: 420,
            easing: FOCUS_EASING,
          }),
          withRepeat(
            withSequence(
              withTiming(nextScaleY * 1.045, {
                duration: 1400,
                easing: MOTION_EASING.easeInOut,
              }),
              withTiming(nextScaleY, {
                duration: 1400,
                easing: MOTION_EASING.easeInOut,
              })
            ),
            -1,
            false
          )
        );

        cardProgress.value = withDelay(
          260,
          withTiming(1, {
            duration: 240,
            easing: MOTION_EASING.standard,
          })
        );
      }
    } else {
      wasVisibleRef.current = false;
      lastStepIdRef.current = null;
      lastGroupRef.current = null;
      lastTargetRef.current = null;
      if (!isClosingRef.current) {
        setIsRendered(false);
      }
    }
  }, [
    visible,
    targetRect,
    step,
    backdropOpacity,
    focusCx,
    focusCy,
    tileScaleX,
    tileScaleY,
    cardProgress,
  ]);

  const finishClose = useCallback(
    (afterClose?: () => void) => {
      setIsRendered(false);
      isClosingRef.current = false;
      onDismiss();
      if (afterClose) {
        afterClose();
      }
    },
    [onDismiss]
  );

  const runDismissAnimation = useCallback(
    (afterClose?: () => void) => {
      if (isClosingRef.current) return;
      isClosingRef.current = true;

      cancelAnimation(tileScaleX);
      cancelAnimation(tileScaleY);

      cardProgress.value = withTiming(0, {
        duration: 130,
        easing: MOTION_EASING.easeOut,
      });

      // Gently open the feathered beam as the scrim fades out
      tileScaleX.value = withTiming(metricsRef.current.targetScaleX * 1.45, {
        duration: 190,
        easing: MOTION_EASING.easeOut,
      });
      tileScaleY.value = withTiming(metricsRef.current.targetScaleY * 1.45, {
        duration: 190,
        easing: MOTION_EASING.easeOut,
      });
      backdropOpacity.value = withTiming(
        0,
        { duration: 190, easing: MOTION_EASING.easeOut },
        (finished) => {
          if (finished) {
            runOnJS(finishClose)(afterClose);
          }
        }
      );
    },
    [backdropOpacity, cardProgress, finishClose, tileScaleX, tileScaleY]
  );

  // Android hardware back button dismisses the spotlight cleanly
  useEffect(() => {
    if (!isRendered) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      runDismissAnimation();
      return true;
    });
    return () => sub.remove();
  }, [isRendered, runDismissAnimation]);

  const handlePrimaryAction = useCallback(() => {
    if (onNext && stepIndex < totalSteps - 1) {
      onNext();
      return;
    }
    runDismissAnimation();
  }, [onNext, runDismissAnimation, stepIndex, totalSteps]);

  const handleTargetPress = useCallback(() => {
    if (displayStep?.onTargetPress) {
      runDismissAnimation(displayStep.onTargetPress);
      return;
    }
    if (onNext && stepIndex < totalSteps - 1) {
      onNext();
      return;
    }
    runDismissAnimation();
  }, [displayStep?.onTargetPress, onNext, runDismissAnimation, stepIndex, totalSteps]);

  // Unified offscreen-composited scrim opacity (prevents overlap darkening between curtains/tile)
  const animatedScrimGroupStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value * SCRIM_TARGET_OPACITY,
  }));

  const animatedTileStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: focusCx.value },
      { translateY: focusCy.value },
      { scaleX: tileScaleX.value },
      { scaleY: tileScaleY.value },
    ],
  }));

  const topCurtainStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          focusCy.value - CURTAIN_ANCHOR_HALF * tileScaleY.value - canvasHeight,
      },
    ],
  }));

  const bottomCurtainStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: focusCy.value + CURTAIN_ANCHOR_HALF * tileScaleY.value,
      },
    ],
  }));

  const leftCurtainStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          focusCx.value - CURTAIN_ANCHOR_HALF * tileScaleX.value - canvasWidth,
      },
    ],
  }));

  const rightCurtainStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: focusCx.value + CURTAIN_ANCHOR_HALF * tileScaleX.value,
      },
    ],
  }));

  // Rect-mode GPU animated styles (halfW = 50 * tileScaleX, halfH = 50 * tileScaleY)
  const rectTopCurtainStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          focusCy.value - (RECT_EDGE_UNIT / 2) * tileScaleY.value - RECT_FEATHER - canvasHeight + 1,
      },
    ],
  }));

  const rectBottomCurtainStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          focusCy.value + (RECT_EDGE_UNIT / 2) * tileScaleY.value + RECT_FEATHER - 1,
      },
    ],
  }));

  const rectLeftCurtainStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          focusCx.value - (RECT_EDGE_UNIT / 2) * tileScaleX.value - RECT_FEATHER - canvasWidth + 1,
      },
    ],
  }));

  const rectRightCurtainStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          focusCx.value + (RECT_EDGE_UNIT / 2) * tileScaleX.value + RECT_FEATHER - 1,
      },
    ],
  }));

  const rectTopEdgeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: focusCx.value },
      {
        translateY:
          focusCy.value - (RECT_EDGE_UNIT / 2) * tileScaleY.value - RECT_FEATHER / 2,
      },
      { scaleX: tileScaleX.value },
    ],
  }));

  const rectBottomEdgeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: focusCx.value },
      {
        translateY:
          focusCy.value + (RECT_EDGE_UNIT / 2) * tileScaleY.value + RECT_FEATHER / 2,
      },
      { scaleX: tileScaleX.value },
    ],
  }));

  const rectLeftEdgeStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          focusCx.value - (RECT_EDGE_UNIT / 2) * tileScaleX.value - RECT_FEATHER / 2,
      },
      { translateY: focusCy.value },
      { scaleY: tileScaleY.value },
    ],
  }));

  const rectRightEdgeStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          focusCx.value + (RECT_EDGE_UNIT / 2) * tileScaleX.value + RECT_FEATHER / 2,
      },
      { translateY: focusCy.value },
      { scaleY: tileScaleY.value },
    ],
  }));

  const rectCornerTLStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          focusCx.value - (RECT_EDGE_UNIT / 2) * tileScaleX.value - RECT_FEATHER,
      },
      {
        translateY:
          focusCy.value - (RECT_EDGE_UNIT / 2) * tileScaleY.value - RECT_FEATHER,
      },
    ],
  }));

  const rectCornerTRStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: focusCx.value + (RECT_EDGE_UNIT / 2) * tileScaleX.value },
      {
        translateY:
          focusCy.value - (RECT_EDGE_UNIT / 2) * tileScaleY.value - RECT_FEATHER,
      },
    ],
  }));

  const rectCornerBLStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          focusCx.value - (RECT_EDGE_UNIT / 2) * tileScaleX.value - RECT_FEATHER,
      },
      { translateY: focusCy.value + (RECT_EDGE_UNIT / 2) * tileScaleY.value },
    ],
  }));

  const rectCornerBRStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: focusCx.value + (RECT_EDGE_UNIT / 2) * tileScaleX.value },
      { translateY: focusCy.value + (RECT_EDGE_UNIT / 2) * tileScaleY.value },
    ],
  }));

  if (!isRendered || !displayRect || !displayStep) {
    return null;
  }

  const hitWidth = Math.max(targetRadiusX * 2 + 12, 68);
  const hitHeight = Math.max(targetRadiusY * 2 + 12, 68);
  const hitBorderRadius = isRect || isEllipse ? 20 : Math.max(hitWidth, hitHeight) / 2;

  return (
    <View
      ref={overlayRef}
      collapsable={false}
      onLayout={handleOverlayLayout}
      style={styles.root}
    >
      {/* GPU-Composited Feathered Spotlight Scrim */}
      <Animated.View
        pointerEvents="none"
        needsOffscreenAlphaCompositing
        renderToHardwareTextureAndroid
        style={[styles.scrimGroup, animatedScrimGroupStyle]}
      >
        {isRect ? (
          <>
            {/* 4 Solid outer curtains hugging the feathered card perimeter */}
            <Animated.View
              style={[
                styles.curtain,
                { left: 0, top: 0, width: canvasWidth, height: canvasHeight },
                rectTopCurtainStyle,
              ]}
            />
            <Animated.View
              style={[
                styles.curtain,
                { left: 0, top: 0, width: canvasWidth, height: canvasHeight },
                rectBottomCurtainStyle,
              ]}
            />
            <Animated.View
              style={[
                styles.curtain,
                { left: 0, top: 0, width: canvasWidth, height: canvasHeight },
                rectLeftCurtainStyle,
              ]}
            />
            <Animated.View
              style={[
                styles.curtain,
                { left: 0, top: 0, width: canvasWidth, height: canvasHeight },
                rectRightCurtainStyle,
              ]}
            />

            {/* 4 Feathered linear edges around the rectangular card */}
            <Animated.View
              style={[
                styles.rectEdgeH,
                { left: -RECT_EDGE_UNIT / 2, top: -RECT_FEATHER / 2 },
                rectTopEdgeStyle,
              ]}
            >
              <RectFeatherEdgeTop />
            </Animated.View>
            <Animated.View
              style={[
                styles.rectEdgeH,
                { left: -RECT_EDGE_UNIT / 2, top: -RECT_FEATHER / 2 },
                rectBottomEdgeStyle,
              ]}
            >
              <RectFeatherEdgeBottom />
            </Animated.View>
            <Animated.View
              style={[
                styles.rectEdgeV,
                { left: -RECT_FEATHER / 2, top: -RECT_EDGE_UNIT / 2 },
                rectLeftEdgeStyle,
              ]}
            >
              <RectFeatherEdgeLeft />
            </Animated.View>
            <Animated.View
              style={[
                styles.rectEdgeV,
                { left: -RECT_FEATHER / 2, top: -RECT_EDGE_UNIT / 2 },
                rectRightEdgeStyle,
              ]}
            >
              <RectFeatherEdgeRight />
            </Animated.View>

            {/* 4 Seamless radial corner tiles */}
            <Animated.View style={[styles.rectCorner, rectCornerTLStyle]}>
              <RectFeatherCorner id="rectCornerTL" cx="100%" cy="100%" />
            </Animated.View>
            <Animated.View style={[styles.rectCorner, rectCornerTRStyle]}>
              <RectFeatherCorner id="rectCornerTR" cx="0%" cy="100%" />
            </Animated.View>
            <Animated.View style={[styles.rectCorner, rectCornerBLStyle]}>
              <RectFeatherCorner id="rectCornerBL" cx="100%" cy="0%" />
            </Animated.View>
            <Animated.View style={[styles.rectCorner, rectCornerBRStyle]}>
              <RectFeatherCorner id="rectCornerBR" cx="0%" cy="0%" />
            </Animated.View>
          </>
        ) : (
          <>
            {/* Top solid curtain */}
            <Animated.View
              style={[
                styles.curtain,
                {
                  left: 0,
                  top: 0,
                  width: canvasWidth,
                  height: canvasHeight,
                },
                topCurtainStyle,
              ]}
            />

            {/* Bottom solid curtain */}
            <Animated.View
              style={[
                styles.curtain,
                {
                  left: 0,
                  top: 0,
                  width: canvasWidth,
                  height: canvasHeight,
                },
                bottomCurtainStyle,
              ]}
            />

            {/* Left solid curtain */}
            <Animated.View
              style={[
                styles.curtain,
                {
                  left: 0,
                  top: 0,
                  width: canvasWidth,
                  height: canvasHeight,
                },
                leftCurtainStyle,
              ]}
            />

            {/* Right solid curtain */}
            <Animated.View
              style={[
                styles.curtain,
                {
                  left: 0,
                  top: 0,
                  width: canvasWidth,
                  height: canvasHeight,
                },
                rightCurtainStyle,
              ]}
            />

            {/* Center static feathered radial gradient tile translated & scaled smoothly on GPU */}
            <Animated.View
              style={[
                styles.tile,
                {
                  left: -BASE_HALF,
                  top: -BASE_HALF,
                },
                animatedTileStyle,
              ]}
            >
              <StaticFeatheredTile />
            </Animated.View>
          </>
        )}
      </Animated.View>

      {/* Tap anywhere on the darkened scrim to advance to next step (or dismiss on final step) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          onNext && stepIndex < totalSteps - 1
            ? 'Next tutorial step'
            : 'Dismiss tutorial overlay'
        }
        onPress={handlePrimaryAction}
        style={StyleSheet.absoluteFill}
      />

      {/* Interactive Pass-Through Hit Zone over the Spotlighted Target */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={displayStep.title}
        onPress={handleTargetPress}
        style={[
          styles.targetHitZone,
          {
            width: hitWidth,
            height: hitHeight,
            borderRadius: hitBorderRadius,
            left: localCx - hitWidth / 2,
            top: localCy - hitHeight / 2,
          },
        ]}
      />

      {/* Speech Bubble (mounted once overlay bounds are measured to avoid position jump) */}
      {hasMeasuredOverlay && (
        <SpotlightCalloutCard
          step={displayStep}
          containerWidth={canvasWidth}
          containerHeight={canvasHeight}
          targetCx={localCx}
          targetCy={localCy}
          targetRadiusY={targetRadiusY}
          progress={cardProgress}
          stepIndex={stepIndex}
          totalSteps={totalSteps}
          onPrimaryAction={handlePrimaryAction}
          onPrev={stepIndex > 0 ? onPrev : undefined}
          onSkip={() => runDismissAnimation()}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    elevation: 9999,
    overflow: 'hidden',
  },
  scrimGroup: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  curtain: {
    position: 'absolute',
    backgroundColor: SCRIM_HEX,
  },
  tile: {
    position: 'absolute',
    width: BASE_TILE_SIZE,
    height: BASE_TILE_SIZE,
  },
  rectEdgeH: {
    position: 'absolute',
    width: RECT_EDGE_UNIT,
    height: RECT_FEATHER,
  },
  rectEdgeV: {
    position: 'absolute',
    width: RECT_FEATHER,
    height: RECT_EDGE_UNIT,
  },
  rectCorner: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: RECT_FEATHER,
    height: RECT_FEATHER,
  },
  targetHitZone: {
    position: 'absolute',
    zIndex: 20,
    backgroundColor: 'transparent',
  },
});
