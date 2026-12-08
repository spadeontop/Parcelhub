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
import { Bell } from 'lucide-react-native';

interface SceneProps {
  active: boolean;
}

/**
 * Slide 4 (Step 04): "Get notified when it's at the hub"
 * Flat Kurzgesagt-style phone (matching OrderScene) with a longer vibrating buzz,
 * iconic flat notification bell badge + pulse ring, and in-screen QR claim pass.
 * Single-timeline (0 -> 1 over 3600ms) deterministic loop:
 * - 0.00..0.10: Phone at rest
 * - 0.10..0.44: Longer phone buzz + notification bell badge pops with expanding pulse ring
 * - 0.36..0.50: Clean QR claim pass pops up inside the phone screen
 * - 0.50..0.84: Hold
 * - 0.84..0.96: Clean reset
 */
export function NotifyClaimScene({ active }: SceneProps) {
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
      withTiming(1, { duration: 3600, easing: Easing.linear }),
      -1,
      false
    );
  }, [active, enterOpacity, enterScale, progress]);

  const rigStyle = useAnimatedStyle(() => ({
    opacity: enterOpacity.value,
    transform: [{ scale: enterScale.value }],
  }));

  const phoneStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      progress.value,
      [0.1, 0.14, 0.18, 0.22, 0.26, 0.3, 0.34, 0.38, 0.42, 0.46],
      [0, -5, 5, -5, 5, -4, 4, -2.5, 2, 0],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ rotate: `${rotate}deg` }],
    };
  });

  const bellBadgeStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      progress.value,
      [0.1, 0.18, 0.23, 0.84, 0.94],
      [0, 1.16, 1, 1, 0],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0.1, 0.15, 0.84, 0.94],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ scale }],
    };
  });

  const bellIconStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      progress.value,
      [0.14, 0.18, 0.22, 0.26, 0.3, 0.34, 0.38, 0.42],
      [0, -18, 18, -16, 16, -10, 10, 0],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ rotate: `${rotate}deg` }],
    };
  });

  const pulseRingStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      progress.value,
      [0.14, 0.46],
      [0.9, 1.85],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0.14, 0.22, 0.46],
      [0, 0.45, 0],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ scale }],
    };
  });

  const qrStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      progress.value,
      [0.34, 0.44, 0.5, 0.84, 0.94],
      [0.72, 1.06, 1, 1, 0.82],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      progress.value,
      [0.34, 0.42, 0.84, 0.94],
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
        <View style={styles.phoneWrap}>
          {/* Minimal flat phone (matches OrderScene) */}
          <Animated.View style={[styles.phoneBody, phoneStyle]}>
            <View style={styles.phoneScreen}>
              {/* Idle placeholder lines */}
              <View style={styles.idleWrap}>
                <View style={styles.idleBlock} />
                <View style={styles.idleLinePrimary} />
                <View style={styles.idleLineMuted} />
              </View>

              {/* Clean parcel-ready overlay */}
              <Animated.View
                pointerEvents="none"
                style={[styles.qrOverlay, qrStyle]}
              >
                <View style={styles.parcelTile}>
                  <View style={styles.parcelBox}>
                    <View style={styles.parcelLid} />
                    <View style={styles.parcelTape} />
                    <View style={styles.parcelLabel} />
                  </View>
                </View>
                <View style={styles.readyPill}>
                  <Text style={styles.readyText}>Ready</Text>
                </View>
              </Animated.View>
            </View>
          </Animated.View>

          {/* Iconic flat notification bell badge + expanding pulse ring */}
          <View style={styles.bellAnchor} pointerEvents="none">
            <Animated.View style={[styles.pulseRing, pulseRingStyle]} />
            <Animated.View style={[styles.bellBadge, bellBadgeStyle]}>
              <Animated.View style={bellIconStyle}>
                <Bell size={20} color="#FFFFFF" strokeWidth={2.5} />
              </Animated.View>
            </Animated.View>
          </View>
        </View>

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
    width: 220,
    height: 204,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
  },
  phoneWrap: {
    width: 156,
    height: 178,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  phoneBody: {
    width: 112,
    height: 168,
    borderRadius: 24,
    backgroundColor: '#163b86',
    padding: 7,
  },
  phoneScreen: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    padding: 10,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  idleWrap: {
    gap: 8,
  },
  idleBlock: {
    width: '100%',
    height: 54,
    borderRadius: 10,
    backgroundColor: '#eef4ff',
  },
  idleLinePrimary: {
    width: '76%',
    height: 7,
    borderRadius: 4,
    backgroundColor: '#cbd5e1',
  },
  idleLineMuted: {
    width: '50%',
    height: 7,
    borderRadius: 4,
    backgroundColor: '#e2e8f0',
  },
  qrOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  parcelTile: {
    width: 66,
    height: 66,
    borderRadius: 16,
    backgroundColor: '#eef4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  parcelBox: {
    width: 40,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#F5C99B',
    overflow: 'hidden',
  },
  parcelLid: {
    width: '100%',
    height: 11,
    backgroundColor: '#FADBB8',
  },
  parcelTape: {
    position: 'absolute',
    top: 0,
    left: 16,
    width: 8,
    height: 16,
    backgroundColor: '#FFFFFF',
  },
  parcelLabel: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    width: 13,
    height: 5,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  readyPill: {
    backgroundColor: '#10b780',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  readyText: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11,
    color: '#FFFFFF',
  },
  bellAnchor: {
    position: 'absolute',
    top: 0,
    right: 6,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#93c5fd',
  },
  bellBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#215cd4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groundLine: {
    width: 172,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
  },
});
