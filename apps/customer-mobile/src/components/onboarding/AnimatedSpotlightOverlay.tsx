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
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { MOTION_EASING } from '../common/motion';
import { SpotlightCalloutCard } from './SpotlightCalloutCard';
import { SpotlightStep, SpotlightTargetRect } from './types';

const SCRIM_HEX = '#0f172a';
const SCRIM_TARGET_OPACITY = 0.78;
const FOCUS_EASING = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Static 180x180 feathered radial spotlight tile rasterized ONCE (never redrawn per frame).
 * - Inner 0%..34% radius (30.6px at scale=1): 100% transparent core for the target control
 * - 34%..94% radius: continuous pixel-smooth radial feather (zero banding)
 * - 94%..100% radius: 100% solid SCRIM_HEX seam margin overlapped by 4 solid curtains
 *   inside one `needsOffscreenAlphaCompositing` layer so opacity applies uniformly once.
 */
const BASE_TILE_SIZE = 180;
const BASE_HALF = BASE_TILE_SIZE / 2; // 90
const CORE_CLEAR_RATIO = 0.34;
const BASE_CORE_RADIUS = BASE_HALF * CORE_CLEAR_RATIO; // 30.6
const CURTAIN_ANCHOR_HALF = BASE_HALF * 0.965; // 86.85 (sits cleanly inside 94%..100% solid margin)

const StaticFeatheredTile = React.memo(() => (
  <Svg width={BASE_TILE_SIZE} height={BASE_TILE_SIZE} viewBox="0 0 180 180">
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
        <Stop offset="34%" stopColor={SCRIM_HEX} stopOpacity="0" />
        <Stop offset="45%" stopColor={SCRIM_HEX} stopOpacity="0.06" />
        <Stop offset="57%" stopColor={SCRIM_HEX} stopOpacity="0.22" />
        <Stop offset="69%" stopColor={SCRIM_HEX} stopOpacity="0.48" />
        <Stop offset="80%" stopColor={SCRIM_HEX} stopOpacity="0.76" />
        <Stop offset="89%" stopColor={SCRIM_HEX} stopOpacity="0.94" />
        <Stop offset="94%" stopColor={SCRIM_HEX} stopOpacity="1" />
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

interface AnimatedSpotlightOverlayProps {
  visible: boolean;
  targetRect: SpotlightTargetRect | null;
  step: SpotlightStep | null;
  stepIndex?: number;
  totalSteps?: number;
  onDismiss: () => void;
  onNext?: () => void;
}

export const AnimatedSpotlightOverlay: React.FC<AnimatedSpotlightOverlayProps> = ({
  visible,
  targetRect,
  step,
  stepIndex = 0,
  totalSteps = 1,
  onDismiss,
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

  // Keep a snapshot of the last active step/rect so exit animations render smoothly.
  const activeStepRef = useRef<SpotlightStep | null>(step);
  const activeRectRef = useRef<SpotlightTargetRect | null>(targetRect);
  if (step) activeStepRef.current = step;
  if (targetRect) activeRectRef.current = targetRect;

  const displayStep = step ?? activeStepRef.current;
  const displayRect = targetRect ?? activeRectRef.current;

  const canvasWidth = overlayBox.width || windowDims.width;
  const canvasHeight = overlayBox.height || windowDims.height;

  const padding = displayStep?.padding ?? 4;
  const targetRadius = displayRect
    ? Math.max(displayRect.width, displayRect.height) / 2 + padding
    : 32;
  const targetScale = targetRadius / BASE_CORE_RADIUS;

  const startRadius = Math.min(
    Math.max(canvasWidth, canvasHeight) * (displayStep?.startRadiusFactor ?? 0.36),
    310
  );
  const startScale = Math.max(targetScale * 2.8, startRadius / BASE_HALF);

  // Exact same-window delta: eliminates Android status-bar / safe-area vertical offset.
  const localCx = displayRect
    ? displayRect.x - overlayBox.x + displayRect.width / 2
    : canvasWidth - 48;
  const localCy = displayRect
    ? displayRect.y - overlayBox.y + displayRect.height / 2
    : canvasHeight - 116;

  // Snapshot latest layout metrics in a ref so onLayout updates never cancel entrance animations.
  const metricsRef = useRef({ startScale, targetScale });
  metricsRef.current = { startScale, targetScale };

  // Shared animation values (100% GPU compositor transforms + opacity)
  const backdropOpacity = useSharedValue(0);
  const tileScale = useSharedValue(startScale);
  const cardProgress = useSharedValue(0);

  const handleOverlayLayout = useCallback((event: LayoutChangeEvent) => {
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
  }, []);

  useEffect(() => {
    if (visible && targetRect && step) {
      if (wasVisibleRef.current) return;
      wasVisibleRef.current = true;
      isClosingRef.current = false;
      setIsRendered(true);

      const { startScale: initStartScale, targetScale: initTargetScale } =
        metricsRef.current;

      cancelAnimation(backdropOpacity);
      cancelAnimation(tileScale);
      cancelAnimation(cardProgress);

      backdropOpacity.value = 0;
      tileScale.value = initStartScale;
      cardProgress.value = 0;

      // 1. Fade in darkened backdrop smoothly
      backdropOpacity.value = withTiming(1, {
        duration: 260,
        easing: MOTION_EASING.easeOut,
      });

      // 2. Contract wide feathered beam smoothly onto the + circle on GPU,
      //    then add a soft, barely-there breathing light pulse.
      tileScale.value = withSequence(
        withDelay(
          40,
          withTiming(initTargetScale, {
            duration: 620,
            easing: FOCUS_EASING,
          })
        ),
        withRepeat(
          withSequence(
            withTiming(initTargetScale * 1.07, {
              duration: 1400,
              easing: MOTION_EASING.easeInOut,
            }),
            withTiming(initTargetScale, {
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
      wasVisibleRef.current = false;
      if (!isClosingRef.current) {
        setIsRendered(false);
      }
    }
  }, [visible, targetRect, step, backdropOpacity, tileScale, cardProgress]);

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

      cancelAnimation(tileScale);

      cardProgress.value = withTiming(0, {
        duration: 130,
        easing: MOTION_EASING.easeOut,
      });

      // Gently open the feathered beam as the scrim fades out
      tileScale.value = withTiming(metricsRef.current.targetScale * 1.55, {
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
    [backdropOpacity, cardProgress, finishClose, tileScale]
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
    runDismissAnimation(displayStep?.onTargetPress);
  }, [displayStep?.onTargetPress, runDismissAnimation]);

  // Unified offscreen-composited scrim opacity (prevents overlap darkening between curtains/tile)
  const animatedScrimGroupStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value * SCRIM_TARGET_OPACITY,
  }));

  const animatedTileStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tileScale.value }],
  }));

  const topCurtainStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -CURTAIN_ANCHOR_HALF * tileScale.value }],
  }));

  const bottomCurtainStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: CURTAIN_ANCHOR_HALF * tileScale.value }],
  }));

  const leftCurtainStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -CURTAIN_ANCHOR_HALF * tileScale.value }],
  }));

  const rightCurtainStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: CURTAIN_ANCHOR_HALF * tileScale.value }],
  }));

  if (!isRendered || !displayRect || !displayStep) {
    return null;
  }

  const hitDiameter = Math.max(targetRadius * 2 + 12, 68);

  return (
    <View
      ref={overlayRef}
      collapsable={false}
      onLayout={handleOverlayLayout}
      style={styles.root}
    >
      {/* GPU-Composited Feathered Spotlight Scrim (1 static RadialGradient tile + 4 solid curtains) */}
      <Animated.View
        pointerEvents="none"
        needsOffscreenAlphaCompositing
        renderToHardwareTextureAndroid
        style={[styles.scrimGroup, animatedScrimGroupStyle]}
      >
        {/* Top solid curtain */}
        <Animated.View
          style={[
            styles.curtain,
            {
              left: 0,
              width: canvasWidth,
              height: canvasHeight,
              bottom: canvasHeight - localCy,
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
              width: canvasWidth,
              height: canvasHeight,
              top: localCy,
            },
            bottomCurtainStyle,
          ]}
        />

        {/* Left solid curtain */}
        <Animated.View
          style={[
            styles.curtain,
            {
              top: 0,
              height: canvasHeight,
              width: canvasWidth,
              right: canvasWidth - localCx,
            },
            leftCurtainStyle,
          ]}
        />

        {/* Right solid curtain */}
        <Animated.View
          style={[
            styles.curtain,
            {
              top: 0,
              height: canvasHeight,
              width: canvasWidth,
              left: localCx,
            },
            rightCurtainStyle,
          ]}
        />

        {/* Center static feathered radial gradient tile scaled smoothly on GPU */}
        <Animated.View
          style={[
            styles.tile,
            {
              left: localCx - BASE_HALF,
              top: localCy - BASE_HALF,
            },
            animatedTileStyle,
          ]}
        >
          <StaticFeatheredTile />
        </Animated.View>
      </Animated.View>

      {/* Tap anywhere on the darkened scrim to dismiss */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss tutorial overlay"
        onPress={() => runDismissAnimation()}
        style={StyleSheet.absoluteFill}
      />

      {/* Interactive Pass-Through Hit Zone over the Spotlighted Button */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={displayStep.title}
        onPress={handleTargetPress}
        style={[
          styles.targetHitZone,
          {
            width: hitDiameter,
            height: hitDiameter,
            borderRadius: hitDiameter / 2,
            left: localCx - hitDiameter / 2,
            top: localCy - hitDiameter / 2,
          },
        ]}
      />

      {/* Introduction Speech Bubble (mounted once overlay bounds are measured to avoid position jump) */}
      {hasMeasuredOverlay && (
        <SpotlightCalloutCard
          step={displayStep}
          containerWidth={canvasWidth}
          containerHeight={canvasHeight}
          targetCx={localCx}
          targetCy={localCy}
          targetRadius={targetRadius}
          progress={cardProgress}
          stepIndex={stepIndex}
          totalSteps={totalSteps}
          onPrimaryAction={handlePrimaryAction}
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
  targetHitZone: {
    position: 'absolute',
    zIndex: 20,
    backgroundColor: 'transparent',
  },
});
