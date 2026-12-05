import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { MOTION_EASING, MOTION_SPRING } from './motion';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const CHECK_LENGTH = 28;

const SPARKS = [
  { color: '#16a34a', tx: -42, ty: -28 },
  { color: '#2563eb', tx: 44, ty: -24 },
  { color: '#4ade80', tx: 46, ty: 24 },
  { color: '#60a5fa', tx: -44, ty: 26 },
  { color: '#16a34a', tx: 0, ty: -48 },
  { color: '#93c5fd', tx: 0, ty: 48 },
] as const;

function SparkDot({ color, tx, ty }: { color: string; tx: number; ty: number }) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      180,
      withTiming(1, { duration: 460, easing: MOTION_EASING.gcash })
    );
    opacity.value = withDelay(
      180,
      withSequence(
        withTiming(1, { duration: 150, easing: MOTION_EASING.easeOut }),
        withTiming(0, { duration: 310, easing: MOTION_EASING.gcash })
      )
    );
  }, [opacity, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const scale = 0.4 + (1 - Math.abs(progress.value - 0.35)) * 0.6;
    return {
      opacity: opacity.value,
      transform: [
        { translateX: progress.value * tx },
        { translateY: progress.value * ty },
        { scale },
      ],
    };
  });

  return <Animated.View style={[styles.spark, { backgroundColor: color }, animatedStyle]} />;
}

export function SuccessBadge() {
  const haloScale = useSharedValue(0.6);
  const haloOpacity = useSharedValue(0);
  const circleScale = useSharedValue(0.35);
  const circleOpacity = useSharedValue(0);
  const rippleScale = useSharedValue(0.88);
  const rippleOpacity = useSharedValue(0);
  const checkOffset = useSharedValue(CHECK_LENGTH);

  useEffect(() => {
    haloScale.value = withTiming(1, { duration: 300, easing: MOTION_EASING.gcash });
    haloOpacity.value = withTiming(1, { duration: 240, easing: MOTION_EASING.gcash });

    circleOpacity.value = withTiming(1, { duration: 160, easing: MOTION_EASING.easeOut });
    circleScale.value = withSpring(1, MOTION_SPRING.pop);

    checkOffset.value = withDelay(
      160,
      withTiming(0, { duration: 260, easing: MOTION_EASING.gcash })
    );

    rippleOpacity.value = withDelay(
      200,
      withSequence(
        withTiming(0.65, { duration: 80 }),
        withTiming(0, { duration: 440, easing: MOTION_EASING.gcash })
      )
    );
    rippleScale.value = withDelay(
      200,
      withTiming(1.42, { duration: 520, easing: MOTION_EASING.gcash })
    );
  }, [
    checkOffset,
    circleOpacity,
    circleScale,
    haloOpacity,
    haloScale,
    rippleOpacity,
    rippleScale,
  ]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.value,
    transform: [{ scale: haloScale.value }],
  }));

  const circleStyle = useAnimatedStyle(() => ({
    opacity: circleOpacity.value,
    transform: [{ scale: circleScale.value }],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: rippleOpacity.value,
    transform: [{ scale: rippleScale.value }],
  }));

  const animatedCheckProps = useAnimatedProps(() => ({
    strokeDashoffset: checkOffset.value,
  }));

  return (
    <View aria-hidden style={styles.wrap}>
      <Animated.View style={[styles.ripple, rippleStyle]} />
      <Animated.View style={[styles.halo, haloStyle]} />
      {SPARKS.map((spark, index) => (
        <SparkDot key={index} color={spark.color} tx={spark.tx} ty={spark.ty} />
      ))}
      <Animated.View style={[styles.circle, circleStyle]}>
        <Svg width={32} height={32} viewBox="0 0 24 24" fill="none">
          <AnimatedPath
            d="M4 12L9 17L20 6"
            stroke="#ffffff"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={CHECK_LENGTH}
            animatedProps={animatedCheckProps}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: 'rgba(22, 163, 74, 0.28)',
  },
  halo: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#dcfce7',
  },
  circle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#16a34a',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#16a34a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  spark: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
