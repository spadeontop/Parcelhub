import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

interface SceneProps {
  active: boolean;
}

/**
 * Slide 0: "Welcome to Parcelhub"
 * Flat, chunky Kurzgesagt-style floating parcel on a full-bleed primary blue screen.
 * Single-timeline (0 -> 1 over 3000ms) deterministic loop.
 */
export function WelcomeHeroScene({ active }: SceneProps) {
  const enterScale = useSharedValue(0.82);
  const enterOpacity = useSharedValue(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      enterScale.value = 0.82;
      enterOpacity.value = 0;
      progress.value = 0;
      return;
    }

    enterOpacity.value = withTiming(1, { duration: 280 });
    enterScale.value = withSpring(1, { damping: 14, stiffness: 140 });

    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.linear }),
      -1,
      false
    );
  }, [active, enterOpacity, enterScale, progress]);

  const rigStyle = useAnimatedStyle(() => ({
    opacity: enterOpacity.value,
    transform: [{ scale: enterScale.value }],
  }));

  const boxStyle = useAnimatedStyle(() => {
    const floatY = interpolate(
      progress.value,
      [0, 0.25, 0.5, 0.75, 1],
      [0, -10, -2, -12, 0],
      Extrapolation.CLAMP
    );
    const tilt = interpolate(
      progress.value,
      [0, 0.25, 0.5, 0.75, 1],
      [-2, 2.5, -1, 2, -2],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ translateY: floatY }, { rotate: `${tilt}deg` }],
    };
  });

  const groundShadowStyle = useAnimatedStyle(() => {
    const scaleX = interpolate(
      progress.value,
      [0, 0.25, 0.5, 0.75, 1],
      [1, 0.84, 0.96, 0.82, 1],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ scaleX }],
    };
  });

  const ringStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      progress.value,
      [0, 0.5, 1],
      [0.94, 1.06, 0.94],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ scale }],
    };
  });

  const dotTopStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      progress.value,
      [0, 0.5, 1],
      [0, -8, 0],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ translateY }],
    };
  });

  const dotRightStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      progress.value,
      [0, 0.5, 1],
      [0, 7, 0],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ translateY }],
    };
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.rig, rigStyle]}>
        {/* Minimal flat accent dots */}
        <Animated.View style={[styles.dotEmerald, dotTopStyle]} />
        <Animated.View style={[styles.dotSky, dotRightStyle]} />
        <View style={styles.dotWhite} />

        {/* Chunky flat parcel box */}
        <Animated.View style={[styles.parcelBox, boxStyle]}>
          <View style={styles.parcelLid} />
          <View style={styles.parcelTape} />
          <View style={styles.parcelLabel}>
            <View style={styles.labelLineLong} />
            <View style={styles.labelLineShort} />
          </View>
        </Animated.View>

        {/* Flat ground oval */}
        <Animated.View style={[styles.groundOval, groundShadowStyle]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rig: {
    width: 240,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdropCircle: {
    position: 'absolute',
    width: 176,
    height: 176,
    borderRadius: 88,
    backgroundColor: '#194cb5',
  },
  dotEmerald: {
    position: 'absolute',
    top: 26,
    left: 34,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10b780',
  },
  dotSky: {
    position: 'absolute',
    top: 46,
    right: 26,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#93c5fd',
  },
  dotWhite: {
    position: 'absolute',
    bottom: 48,
    left: 24,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  parcelBox: {
    width: 126,
    height: 116,
    borderRadius: 24,
    backgroundColor: '#F5C99B',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 18,
  },
  parcelLid: {
    width: '100%',
    height: 30,
    backgroundColor: '#FADBB8',
  },
  parcelTape: {
    position: 'absolute',
    top: 0,
    width: 28,
    height: 48,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    backgroundColor: '#FFFFFF',
  },
  parcelLabel: {
    position: 'absolute',
    bottom: 18,
    left: 18,
    width: 48,
    height: 26,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    justifyContent: 'center',
    gap: 5,
  },
  labelLineLong: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#215cd4',
  },
  labelLineShort: {
    width: '62%',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#93c5fd',
  },
  groundOval: {
    width: 94,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#163b86',
  },
});
