import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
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

const SCRIM_COLOR = 'rgba(15, 23, 42, 0.78)';
const FOCUS_EASING = Easing.bezier(0.16, 1, 0.3, 1);

interface AnimatedSpotlightOverlayProps {
  visible: boolean;
  targetRect: SpotlightTargetRect | null;
  step: SpotlightStep;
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

export const AnimatedSpotlightOverlay: React.FC<AnimatedSpotlightOverlayProps> = ({
  visible,
  targetRect,
  step,
  stepIndex = 0,
  totalSteps = 1,
  onDismiss,
  onNext,
}) => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const overlayRef = useRef<View>(null);
  const [overlayOffset, setOverlayOffset] = useState({ x: 0, y: 0 });
  const [modalMounted, setModalMounted] = useState(false);
  const isClosingRef = useRef(false);
  const wasVisibleRef = useRef(false);

  const padding = step.padding ?? 10;
  const targetRadius = targetRect
    ? Math.max(targetRect.width, targetRect.height) / 2 + padding
    : 38;
  const startRadius = Math.min(
    Math.max(screenWidth, screenHeight) * (step.startRadiusFactor ?? 0.44),
    380
  );

  const localCx = targetRect
    ? targetRect.x - overlayOffset.x + targetRect.width / 2
    : screenWidth - 48;
  const localCy = targetRect
    ? targetRect.y - overlayOffset.y + targetRect.height / 2
    : screenHeight - 116;

  // Shared animation values (all UI-thread driven)
  const backdropOpacity = useSharedValue(0);
  const cutoutRadius = useSharedValue(startRadius);
  const cutoutCx = useSharedValue(localCx);
  const cutoutCy = useSharedValue(localCy);
  const cardProgress = useSharedValue(0);
  const focusRingOpacity = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);

  useEffect(() => {
    cutoutCx.value = localCx;
    cutoutCy.value = localCy;
  }, [cutoutCx, cutoutCy, localCx, localCy]);

  const measureOverlayOrigin = useCallback(() => {
    overlayRef.current?.measureInWindow((x, y) => {
      if (Number.isFinite(x) && Number.isFinite(y)) {
        setOverlayOffset((prev) =>
          prev.x === x && prev.y === y ? prev : { x, y }
        );
      }
    });
  }, []);

  useEffect(() => {
    if (visible && targetRect) {
      if (wasVisibleRef.current) return;
      wasVisibleRef.current = true;
      isClosingRef.current = false;
      setModalMounted(true);

      // Reset to starting state: wide spotlight opening, subtle fade-in
      cancelAnimation(backdropOpacity);
      cancelAnimation(cutoutRadius);
      cancelAnimation(cardProgress);
      cancelAnimation(focusRingOpacity);
      cancelAnimation(pulseScale);
      cancelAnimation(pulseOpacity);

      backdropOpacity.value = 0;
      cutoutRadius.value = startRadius;
      cutoutCx.value = localCx;
      cutoutCy.value = localCy;
      cardProgress.value = 0;
      focusRingOpacity.value = 0;
      pulseScale.value = 1;
      pulseOpacity.value = 0;

      // 1. Darken surroundings smoothly
      backdropOpacity.value = withTiming(1, {
        duration: 280,
        easing: MOTION_EASING.easeOut,
      });

      // 2. Contract large spotlight smoothly onto the target circle for emphasis
      cutoutRadius.value = withDelay(
        50,
        withTiming(targetRadius, {
          duration: 660,
          easing: FOCUS_EASING,
        })
      );

      // 3. Reveal crisp ring + callout card as the spotlight locks in
      focusRingOpacity.value = withDelay(
        500,
        withTiming(1, {
          duration: 260,
          easing: MOTION_EASING.easeOut,
        })
      );

      cardProgress.value = withDelay(
        480,
        withTiming(1, {
          duration: 300,
          easing: MOTION_EASING.gcash,
        })
      );

      // 4. Gentle repeating emphasis pulse around the spotlighted circle
      pulseOpacity.value = withDelay(
        760,
        withRepeat(
          withSequence(
            withTiming(0.65, { duration: 160, easing: MOTION_EASING.easeOut }),
            withTiming(0, { duration: 1350, easing: MOTION_EASING.easeOut }),
            withTiming(0, { duration: 350 })
          ),
          -1,
          false
        )
      );

      pulseScale.value = withDelay(
        760,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 0 }),
            withTiming(1.42, { duration: 1510, easing: MOTION_EASING.easeOut }),
            withTiming(1, { duration: 350 })
          ),
          -1,
          false
        )
      );
    } else {
      wasVisibleRef.current = false;
      if (!isClosingRef.current) {
        setModalMounted(false);
      }
    }
  }, [
    visible,
    targetRect,
    startRadius,
    targetRadius,
    localCx,
    localCy,
    backdropOpacity,
    cutoutRadius,
    cutoutCx,
    cutoutCy,
    cardProgress,
    focusRingOpacity,
    pulseOpacity,
    pulseScale,
  ]);

  const finishClose = useCallback(
    (afterClose?: () => void) => {
      setModalMounted(false);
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

      cancelAnimation(pulseOpacity);
      cancelAnimation(pulseScale);

      cardProgress.value = withTiming(0, {
        duration: 150,
        easing: MOTION_EASING.easeOut,
      });
      focusRingOpacity.value = withTiming(0, { duration: 120 });
      pulseOpacity.value = withTiming(0, { duration: 120 });

      // Subtle aperture release as the overlay fades out
      cutoutRadius.value = withTiming(targetRadius + 36, {
        duration: 210,
        easing: MOTION_EASING.easeOut,
      });
      backdropOpacity.value = withTiming(
        0,
        { duration: 210, easing: MOTION_EASING.easeOut },
        (finished) => {
          if (finished) {
            runOnJS(finishClose)(afterClose);
          }
        }
      );
    },
    [
      backdropOpacity,
      cardProgress,
      cutoutRadius,
      finishClose,
      focusRingOpacity,
      pulseOpacity,
      pulseScale,
      targetRadius,
    ]
  );

  const handlePrimaryAction = useCallback(() => {
    if (onNext && stepIndex < totalSteps - 1) {
      onNext();
      return;
    }
    runDismissAnimation();
  }, [onNext, runDismissAnimation, stepIndex, totalSteps]);

  const handleTargetPress = useCallback(() => {
    runDismissAnimation(step.onTargetPress);
  }, [runDismissAnimation, step.onTargetPress]);

  const animatedScrimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const animatedCutoutProps = useAnimatedProps(() => ({
    d: buildCutoutPath(
      screenWidth,
      screenHeight,
      cutoutCx.value,
      cutoutCy.value,
      cutoutRadius.value
    ),
  }));

  const animatedFocusRingStyle = useAnimatedStyle(() => ({
    opacity: focusRingOpacity.value,
  }));

  const animatedPulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: pulseScale.value }],
  }));

  if (!modalMounted || !targetRect) {
    return null;
  }

  const ringDiameter = targetRadius * 2;
  const hitDiameter = Math.max(ringDiameter, 64);

  return (
    <Modal
      visible={modalMounted}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={() => runDismissAnimation()}
    >
      <View
        ref={overlayRef}
        collapsable={false}
        onLayout={measureOverlayOrigin}
        style={styles.root}
      >
        {/* Animated Darkened Backdrop with Shrinking Circular Spotlight Cutout */}
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, animatedScrimStyle]}
        >
          <Svg width={screenWidth} height={screenHeight}>
            <AnimatedPath
              d={buildCutoutPath(
                screenWidth,
                screenHeight,
                localCx,
                localCy,
                startRadius
              )}
              fill={SCRIM_COLOR}
              fillRule="evenodd"
              animatedProps={animatedCutoutProps}
            />
          </Svg>
        </Animated.View>

        {/* Tap anywhere on the darkened backdrop to dismiss */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss tutorial overlay"
          onPress={() => runDismissAnimation()}
          style={StyleSheet.absoluteFill}
        />

        {/* Soft Repeating Pulse Ring around the Spotlighted Circle */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulseRing,
            {
              width: ringDiameter,
              height: ringDiameter,
              borderRadius: targetRadius,
              left: localCx - targetRadius,
              top: localCy - targetRadius,
            },
            animatedPulseStyle,
          ]}
        />

        {/* Crisp Static Halo Rim locked onto the Spotlight Edge */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.focusRing,
            {
              width: ringDiameter,
              height: ringDiameter,
              borderRadius: targetRadius,
              left: localCx - targetRadius,
              top: localCy - targetRadius,
            },
            animatedFocusRingStyle,
          ]}
        />

        {/* Interactive Pass-Through Hit Zone over the Spotlighted Button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={step.title}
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

        {/* Introduction Tooltip / Callout Card */}
        <SpotlightCalloutCard
          step={step}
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
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  focusRing: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    zIndex: 15,
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: 'rgba(147, 197, 253, 0.9)',
    zIndex: 14,
  },
  targetHitZone: {
    position: 'absolute',
    zIndex: 20,
    backgroundColor: 'transparent',
  },
});
