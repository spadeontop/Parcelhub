import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { Check } from 'lucide-react-native';
import { ParcelHubLogoSvg } from '../../../common/Icons';

interface SceneProps {
  active: boolean;
}

/**
 * Slide 3 (Step 03): "We receive it on your behalf"
 * Flat Kurzgesagt-style delivery van + ParcelHub stall (matching PaymentScene).
 * Single-timeline (0 -> 1 over 3400ms) deterministic loop:
 * - 0.00..0.24: Flat delivery van rolls in from the left and stops
 * - 0.24..0.54: Kraft parcel box glides in a gentle arc into the stall window & shrinks in
 * - 0.54..0.68: Stall pops + emerald check badge appears above the awning
 * - 0.68..0.88: Hold
 * - 0.88..1.00: Clean reset
 */
export function HubReceiveScene({ active }: SceneProps) {
  const enterScale = useSharedValue(0.88);
  const enterOpacity = useSharedValue(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      enterScale.value = 0.88;
      enterOpacity.value = 0;
      progress.value = 0;
      return;
    }

    enterOpacity.value = withTiming(1, { duration: 220 });
    enterScale.value = withSpring(1, { damping: 16, stiffness: 180 });

    // Slower full-story loop (4800ms):
    // backing (0..0.18) -> stop (0.18..0.28) -> parcel (0.28..0.54) ->
    // stop & stall pop (0.54..0.74) -> forward (0.74..0.92) -> reset
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration: 4800, easing: Easing.linear }),
      -1,
      false
    );
  }, [active, enterOpacity, enterScale, progress]);

  const rigStyle = useAnimatedStyle(() => ({
    opacity: enterOpacity.value,
    transform: [{ scale: enterScale.value }],
  }));

  const truckStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      progress.value,
      [0, 0.18, 0.74, 0.92],
      [-176, -120, -120, -176],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0, 0.06, 0.86, 0.94],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ translateX }],
    };
  });

  const parcelStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      progress.value,
      [0.28, 0.36, 0.52, 0.56],
      [-74, -52, 42, 46],
      Extrapolation.CLAMP
    );
    const translateY = interpolate(
      progress.value,
      [0.28, 0.4, 0.52],
      [6, -22, 4],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      progress.value,
      [0.28, 0.34, 0.42, 0.52, 0.56],
      [0.45, 1, 1, 0.34, 0.2],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0.28, 0.32, 0.49, 0.56],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );

    return {
      opacity,
      transform: [{ translateX }, { translateY }, { scale }],
    };
  });

  const stallStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      progress.value,
      [0.54, 0.59, 0.64, 0.68],
      [1, 1.09, 0.98, 1],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ scale }],
    };
  });

  const badgeStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      progress.value,
      [0.56, 0.62, 0.67, 0.8, 0.88],
      [0, 1.16, 1, 1, 0],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0.56, 0.61, 0.8, 0.88],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ scale }],
    };
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.rig, rigStyle]}>
        {/* Flat ParcelHub stall / kiosk (matches PaymentScene) */}
        <Animated.View style={[styles.stall, stallStyle]}>
          <View style={styles.awningWrap}>
            <View style={styles.awningBanner}>
              <ParcelHubLogoSvg size={16} />
              <Text style={styles.brandName}>ParcelHub</Text>
            </View>
            <View style={styles.awningStripes}>
              <View style={styles.stripeLight} />
              <View style={styles.stripeDark} />
              <View style={styles.stripeLight} />
              <View style={styles.stripeDark} />
              <View style={styles.stripeLight} />
            </View>
          </View>

          <View style={styles.stallBody}>
            <View style={styles.windowFrame} />
            <View style={styles.counterLedge} />
          </View>

          <Animated.View style={[styles.checkBadge, badgeStyle]}>
            <Check size={18} color="#FFFFFF" strokeWidth={3} />
          </Animated.View>
        </Animated.View>

        {/* Large delivery truck rear (backing in from the left) */}
        <Animated.View style={[styles.truckRear, truckStyle]}>
          <View style={styles.truckBody}>
            <View style={styles.truckRoofTrim} />
            <View style={styles.truckTailLight} />
            <View style={styles.truckBumper} />
          </View>
          <View style={styles.truckWheel} />
        </Animated.View>

        {/* Simple flat kraft parcel box */}
        <Animated.View style={[styles.parcelBox, parcelStyle]}>
          <View style={styles.parcelLid} />
          <View style={styles.parcelTape} />
          <View style={styles.parcelLabel} />
        </Animated.View>

        {/* Flat ground base */}
        <View style={styles.groundLine} />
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
    width: 300,
    height: 200,
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  stall: {
    width: 156,
    alignItems: 'center',
    marginLeft: 76,
    marginBottom: 8,
    zIndex: 1,
  },
  awningWrap: {
    width: 156,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#215cd4',
    zIndex: 2,
  },
  awningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    backgroundColor: '#215cd4',
  },
  brandName: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 12,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  awningStripes: {
    height: 12,
    flexDirection: 'row',
  },
  stripeLight: {
    flex: 1,
    backgroundColor: '#3b82f6',
  },
  stripeDark: {
    flex: 1,
    backgroundColor: '#163b86',
  },
  stallBody: {
    width: 138,
    height: 98,
    backgroundColor: '#eef4ff',
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    gap: 10,
  },
  windowFrame: {
    width: 82,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#163b86',
  },
  counterLedge: {
    width: 98,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#215cd4',
  },
  checkBadge: {
    position: 'absolute',
    top: -12,
    right: -10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#10b780',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  truckRear: {
    position: 'absolute',
    bottom: 14,
    alignItems: 'flex-end',
    zIndex: 2,
  },
  truckBody: {
    width: 88,
    height: 102,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 6,
    backgroundColor: '#cbd5e1',
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  truckRoofTrim: {
    width: '100%',
    height: 12,
    backgroundColor: '#94a3b8',
  },
  truckTailLight: {
    position: 'absolute',
    right: 0,
    bottom: 18,
    width: 8,
    height: 18,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    backgroundColor: '#ef4444',
  },
  truckBumper: {
    width: '100%',
    height: 10,
    backgroundColor: '#163b86',
  },
  truckWheel: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#163b86',
    marginTop: -17,
    marginRight: 36,
  },
  parcelBox: {
    position: 'absolute',
    bottom: 58,
    width: 38,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#F5C99B',
    overflow: 'hidden',
    zIndex: 3,
  },
  parcelLid: {
    width: '100%',
    height: 10,
    backgroundColor: '#FADBB8',
  },
  parcelTape: {
    position: 'absolute',
    top: 0,
    left: 15,
    width: 8,
    height: 15,
    backgroundColor: '#FFFFFF',
  },
  parcelLabel: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    width: 12,
    height: 5,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  groundLine: {
    width: 210,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
  },
});
