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
  SharedValue,
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { MOTION_EASING } from '../common/motion';
import { SpotlightCalloutCard } from './SpotlightCalloutCard';
import { SpotlightStep, SpotlightTargetRect } from './types';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const SCRIM_HEX = '#0f172a';
const FOCUS_EASING = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Progressive concentric feather bands (inner clear core -> soft radial falloff -> ~76% scrim).
 * Stacked SVG even-odd paths animate cleanly on the UI thread across Android Fabric & iOS
 * with zero hard cutout rim and zero RadialGradient cache-invalidation glitches.
 */
const FEATHER_BANDS: ReadonlyArray<{ offset: number; opacity: number }> = [
  { offset: 0, opacity: 0.045 },
  { offset: 4, opacity: 0.07 },
  { offset: 8, opacity: 0.095 },
  { offset: 13, opacity: 0.12 },
  { offset: 18, opacity: 0.145 },
  { offset: 24, opacity: 0.165 },
  { offset: 30, opacity: 0.17 },
  { offset: 37, opacity: 0.165 },
  { offset: 45, opacity: 0.15 },
  { offset: 54, opacity: 0.13 },
];

interface AnimatedSpotlightOverlayProps {
  visible: boolean;
  targetRect: SpotlightTargetRect | null;
  step: SpotlightStep | null;
  stepIndex?: number;
  totalSteps?: number;
  onDismiss: () => void;
  onNext?: () => void;
}

function buildCutoutPath(
  width: number,
  height: number,
  cx: number,
  cy: number,
  radius: number
): string {
  'worklet';
  const r = Math.max(0.5, radius);
  return (
    `M 0 0 H ${width} V ${height} H 0 Z ` +
    `M ${cx - r} ${cy} ` +
    `A ${r} ${r} 0 1 0 ${cx + r} ${cy} ` +
    `A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`
  );
}

interface FeatherBandPathProps {
  width: number;
  height: number;
  cx: SharedValue<number>;
  cy: SharedValue<number>;
  baseRadius: SharedValue<number>;
  offset: number;
  opacity: number;
  initialCx: number;
  initialCy: number;
  initialRadius: number;
}

const FeatherBandPath: React.FC<FeatherBandPathProps> = React.memo(
  ({
    width,
    height,
    cx,
    cy,
    baseRadius,
    offset,
    opacity,
    initialCx,
    initialCy,
    initialRadius,
  }) => {
    const animatedProps = useAnimatedProps(() => ({
      d: buildCutoutPath(
        width,
        height,
        cx.value,
        cy.value,
        baseRadius.value + offset
      ),
    }));

    return (
      <AnimatedPath
        d={buildCutoutPath(
          width,
          height,
          initialCx,
          initialCy,
          initialRadius + offset
        )}
        fill={SCRIM_HEX}
        fillOpacity={opacity}
        fillRule="evenodd"
        animatedProps={animatedProps}
      />
    );
  }
);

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
  const startRadius = Math.min(
    Math.max(canvasWidth, canvasHeight) * (displayStep?.startRadiusFactor ?? 0.44),
    380
  );

  // Exact same-window delta: eliminates Android status-bar / safe-area vertical offset.
  const localCx = displayRect
    ? displayRect.x - overlayBox.x + displayRect.width / 2
    : canvasWidth - 48;
  const localCy = displayRect
    ? displayRect.y - overlayBox.y + displayRect.height / 2
    : canvasHeight - 116;

  // Snapshot latest layout metrics in a ref so onLayout updates never cancel entrance animations.
  const metricsRef = useRef({ startRadius, targetRadius, localCx, localCy });
  metricsRef.current = { startRadius, targetRadius, localCx, localCy };

  // Shared animation values (100% UI-thread driven)
  const backdropOpacity = useSharedValue(0);
  const cutoutRadius = useSharedValue(startRadius);
  const cutoutCx = useSharedValue(localCx);
  const cutoutCy = useSharedValue(localCy);
  const cardProgress = useSharedValue(0);

  useEffect(() => {
    cutoutCx.value = localCx;
    cutoutCy.value = localCy;
  }, [cutoutCx, cutoutCy, localCx, localCy]);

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
    });
  }, []);

  useEffect(() => {
    if (visible && targetRect && step) {
      if (wasVisibleRef.current) return;
      wasVisibleRef.current = true;
      isClosingRef.current = false;
      setIsRendered(true);

      const {
        startRadius: initStartRadius,
        targetRadius: initTargetRadius,
        localCx: initCx,
        localCy: initCy,
      } = metricsRef.current;

      cancelAnimation(backdropOpacity);
      cancelAnimation(cutoutRadius);
      cancelAnimation(cardProgress);

      backdropOpacity.value = 0;
      cutoutRadius.value = initStartRadius;
      cutoutCx.value = initCx;
      cutoutCy.value = initCy;
      cardProgress.value = 0;

      // 1. Fade in darkened backdrop smoothly
      backdropOpacity.value = withTiming(1, {
        duration: 280,
        easing: MOTION_EASING.easeOut,
      });

      // 2. Contract wide feathered spotlight smoothly onto the + circle,
      //    then add a subtle living light breath around the feathered focus.
      cutoutRadius.value = withSequence(
        withDelay(
          45,
          withTiming(initTargetRadius, {
            duration: 660,
            easing: FOCUS_EASING,
          })
        ),
        withRepeat(
          withSequence(
            withTiming(initTargetRadius + 3.5, {
              duration: 1350,
              easing: MOTION_EASING.easeInOut,
            }),
            withTiming(initTargetRadius, {
              duration: 1350,
              easing: MOTION_EASING.easeInOut,
            })
          ),
          -1,
          false
        )
      );

      // 3. Reveal speech bubble cleanly as the spotlight settles
      cardProgress.value = withDelay(
        480,
        withTiming(1, {
          duration: 280,
          easing: MOTION_EASING.gcash,
        })
      );
    } else {
      wasVisibleRef.current = false;
      if (!isClosingRef.current) {
        setIsRendered(false);
      }
    }
  }, [
    visible,
    targetRect,
    step,
    backdropOpacity,
    cutoutRadius,
    cutoutCx,
    cutoutCy,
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

      cancelAnimation(cutoutRadius);

      cardProgress.value = withTiming(0, {
        duration: 140,
        easing: MOTION_EASING.easeOut,
      });

      // Gently open the feathered beam as the scrim fades out
      cutoutRadius.value = withTiming(targetRadius + 40, {
        duration: 200,
        easing: MOTION_EASING.easeOut,
      });
      backdropOpacity.value = withTiming(
        0,
        { duration: 200, easing: MOTION_EASING.easeOut },
        (finished) => {
          if (finished) {
            runOnJS(finishClose)(afterClose);
          }
        }
      );
    },
    [backdropOpacity, cardProgress, cutoutRadius, finishClose, targetRadius]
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

  const animatedScrimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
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
      {/* Animated Darkened Backdrop with Soft Feathered Circular Spotlight */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, animatedScrimStyle]}
      >
        <Svg width={canvasWidth} height={canvasHeight}>
          {FEATHER_BANDS.map((band) => (
            <FeatherBandPath
              key={band.offset}
              width={canvasWidth}
              height={canvasHeight}
              cx={cutoutCx}
              cy={cutoutCy}
              baseRadius={cutoutRadius}
              offset={band.offset}
              opacity={band.opacity}
              initialCx={localCx}
              initialCy={localCy}
              initialRadius={startRadius}
            />
          ))}
        </Svg>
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

      {/* Introduction Speech Bubble */}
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
  },
  targetHitZone: {
    position: 'absolute',
    zIndex: 20,
    backgroundColor: 'transparent',
  },
});
