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
 * Slide 2 (Step 02): "Leave payment to us"
 * Flat Kurzgesagt-style Parcelhub stall/kiosk.
 * Single-timeline (0 -> 1 over 3200ms) deterministic loop:
 * - 0.00..0.18: Chunky flat payment bill appears on the left
 * - 0.18..0.50: Payment glides into the stall counter window and shrinks as it enters
 * - 0.50..0.62: Stall does a happy bounce + emerald check badge pops above the awning
 * - 0.62..0.86: Hold
 * - 0.86..1.00: Clean reset
 */
export function PaymentScene({ active }: SceneProps) {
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

    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration: 3200, easing: Easing.linear }),
      -1,
      false
    );
  }, [active, enterOpacity, enterScale, progress]);

  const rigStyle = useAnimatedStyle(() => ({
    opacity: enterOpacity.value,
    transform: [{ scale: enterScale.value }],
  }));

  const paymentStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      progress.value,
      [0, 0.14, 0.48, 0.52],
      [-74, -68, 22, 26],
      Extrapolation.CLAMP
    );
    const translateY = interpolate(
      progress.value,
      [0, 0.48],
      [2, 4],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      progress.value,
      [0, 0.12, 0.24, 0.48, 0.52],
      [0.65, 1, 1, 0.34, 0.2],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0, 0.1, 0.44, 0.52],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );

    return {
      opacity,
      transform: [{ translateX }, { translateY }, { scale }],
    };
  });

  const coinGoldStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      progress.value,
      [0.04, 0.18, 0.52, 0.56],
      [-72, -64, 24, 28],
      Extrapolation.CLAMP
    );
    const translateY = interpolate(
      progress.value,
      [0.04, 0.52],
      [16, 6],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      progress.value,
      [0.04, 0.16, 0.28, 0.52, 0.56],
      [0.5, 1, 1, 0.36, 0.2],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0.04, 0.14, 0.48, 0.56],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );

    return {
      opacity,
      transform: [{ translateX }, { translateY }, { scale }],
    };
  });

  const coinBronzeStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      progress.value,
      [0.08, 0.22, 0.56, 0.6],
      [-56, -48, 26, 30],
      Extrapolation.CLAMP
    );
    const translateY = interpolate(
      progress.value,
      [0.08, 0.56],
      [20, 8],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      progress.value,
      [0.08, 0.2, 0.32, 0.56, 0.6],
      [0.5, 1, 1, 0.36, 0.2],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0.08, 0.18, 0.52, 0.6],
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
      [0.52, 0.58, 0.64, 0.68],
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
      [0.56, 0.64, 0.7, 0.86, 0.94],
      [0, 1.16, 1, 1, 0],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0.56, 0.62, 0.86, 0.94],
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
        {/* Flat ParcelHub stall / kiosk with integrated awning branding */}
        <Animated.View style={[styles.stall, stallStyle]}>
          {/* Top fascia banner + striped awning trim */}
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

          {/* Storefront body */}
          <View style={styles.stallBody}>
            {/* Counter window where payment enters */}
            <View style={styles.windowFrame} />
            {/* Counter ledge */}
            <View style={styles.counterLedge} />
          </View>

          {/* Emerald confirmation badge */}
          <Animated.View style={[styles.checkBadge, badgeStyle]}>
            <Check size={18} color="#FFFFFF" strokeWidth={3} />
          </Animated.View>
        </Animated.View>

        {/* Simple flat paper bill */}
        <Animated.View style={[styles.paymentBill, paymentStyle]}>
          <Text style={styles.billSymbol}>₱</Text>
        </Animated.View>

        {/* Two solid flat coins (gold & bronze) */}
        <Animated.View style={[styles.coinGold, coinGoldStyle]} />
        <Animated.View style={[styles.coinBronze, coinBronzeStyle]} />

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
    width: 260,
    height: 200,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  stall: {
    width: 156,
    alignItems: 'center',
    marginLeft: 32,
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
  },
  windowFrame: {
    width: 82,
    height: 50,
    borderRadius: 12,
    backgroundColor: '#163b86',
  },
  counterLedge: {
    width: 98,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#215cd4',
    marginTop: 7,
  },
  checkBadge: {
    position: 'absolute',
    top: -12,
    right: -10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#10b780',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  paymentBill: {
    position: 'absolute',
    bottom: 50,
    left: 60,
    width: 68,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#10b780',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  billSymbol: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 20,
    color: '#FFFFFF',
  },
  coinGold: {
    position: 'absolute',
    bottom: 52,
    left: 74,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#f59e0b',
    zIndex: 4,
  },
  coinBronze: {
    position: 'absolute',
    bottom: 50,
    left: 86,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#b45309',
    zIndex: 4,
  },
  groundLine: {
    width: 196,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e2e8f0',
  },
});
