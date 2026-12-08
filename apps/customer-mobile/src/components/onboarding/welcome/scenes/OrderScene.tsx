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

interface SceneProps {
  active: boolean;
}

/**
 * Slide 1: "You make the order"
 * Single-timeline (0 -> 1 over 3000ms) deterministic loop so every beat stays 100% locked:
 * - 0.00..0.16: Idle on phone screen with blue CTA button
 * - 0.16..0.28: Gentle hand/phone tap nudge + button press
 * - 0.28..0.44: Emerald "Order Placed" overlay pops up smoothly inside the phone
 * - 0.44..0.82: Hold so user clearly reads the confirmation
 * - 0.82..0.94: Clean fade/scale back to the order screen
 */
export function OrderScene({ active }: SceneProps) {
  const enterY = useSharedValue(36);
  const enterOpacity = useSharedValue(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      enterY.value = 36;
      enterOpacity.value = 0;
      progress.value = 0;
      return;
    }

    enterOpacity.value = withTiming(1, { duration: 260 });
    enterY.value = withSpring(0, { damping: 15, stiffness: 150 });

    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.linear }),
      -1,
      false
    );
  }, [active, enterOpacity, enterY, progress]);

  const rigStyle = useAnimatedStyle(() => {
    const nudge = interpolate(
      progress.value,
      [0.14, 0.2, 0.27],
      [0, 1, 0],
      Extrapolation.CLAMP
    );

    return {
      opacity: enterOpacity.value,
      transform: [
        { translateY: enterY.value + nudge * 4 },
        { rotate: `${nudge * 1.8}deg` },
      ],
    };
  });

  const buyBtnStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      progress.value,
      [0.14, 0.2, 0.27],
      [1, 0.9, 1],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ scale }],
    };
  });

  const successOverlayStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      progress.value,
      [0.24, 0.32, 0.82, 0.92],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    const scale = interpolate(
      progress.value,
      [0.24, 0.34, 0.4, 0.82, 0.92],
      [0.86, 1.04, 1, 1, 0.92],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ scale }],
    };
  });

  const checkBadgeStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      progress.value,
      [0.28, 0.38, 0.44, 0.82, 0.92],
      [0.4, 1.16, 1, 1, 0.6],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ scale }],
    };
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.rig, rigStyle]}>
        {/* Chunky flat Kurzgesagt-style rounded-capsule arm/hand */}
        <View style={styles.armCapsule} />

        {/* Minimal rounded-rectangle phone */}
        <View style={styles.phoneBody}>
          <View style={styles.phoneScreen}>
            {/* Default minimal order screen */}
            <View style={styles.uiBlockTop} />
            <View style={styles.uiLineRow}>
              <View style={styles.uiLinePrimary} />
              <View style={styles.uiLineMuted} />
            </View>
            <Animated.View style={[styles.buyBtn, buyBtnStyle]} />

            {/* Clean in-screen "Order Placed" confirmation overlay */}
            <Animated.View
              pointerEvents="none"
              style={[styles.successOverlay, successOverlayStyle]}
            >
              <Animated.View style={[styles.checkCircle, checkBadgeStyle]}>
                <Check size={20} color="#FFFFFF" strokeWidth={3} />
              </Animated.View>
              <Text style={styles.successTitle}>Ordered!</Text>
              <View style={styles.successLine} />
            </Animated.View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const SKIN_LIGHT = '#F6C7A6';

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  rig: {
    width: 220,
    height: 214,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  armCapsule: {
    position: 'absolute',
    bottom: -14,
    left: -34,
    width: 196,
    height: 76,
    borderRadius: 38,
    backgroundColor: SKIN_LIGHT,
    transform: [{ rotate: '-24deg' }],
    zIndex: 1,
  },
  phoneBody: {
    width: 104,
    height: 164,
    borderRadius: 22,
    backgroundColor: '#163b86',
    padding: 7,
    marginBottom: 22,
    marginLeft: 16,
    zIndex: 2,
  },
  phoneScreen: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: 10,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  uiBlockTop: {
    width: '100%',
    height: 52,
    borderRadius: 10,
    backgroundColor: '#eef4ff',
  },
  uiLineRow: {
    gap: 6,
  },
  uiLinePrimary: {
    width: '78%',
    height: 7,
    borderRadius: 4,
    backgroundColor: '#cbd5e1',
  },
  uiLineMuted: {
    width: '52%',
    height: 7,
    borderRadius: 4,
    backgroundColor: '#e2e8f0',
  },
  buyBtn: {
    width: '100%',
    height: 24,
    borderRadius: 8,
    backgroundColor: '#215cd4',
  },
  successOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    gap: 8,
  },
  checkCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#10b780',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065f46',
  },
  successLine: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#a7f3d0',
  },
});
