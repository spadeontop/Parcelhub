import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Bell, QrCode } from 'lucide-react-native';

interface SceneProps {
  active: boolean;
}

/**
 * Slide 4: "Get notified when it's at the hub"
 * Push notification banner drops in with a ringing bell -> QR claim pass slides up below.
 */
export function NotifyClaimScene({ active }: SceneProps) {
  const bannerY = useSharedValue(-24);
  const bannerOpacity = useSharedValue(0);
  const bellTilt = useSharedValue(0);
  const qrY = useSharedValue(24);
  const qrOpacity = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      bannerY.value = -24;
      bannerOpacity.value = 0;
      bellTilt.value = 0;
      qrY.value = 24;
      qrOpacity.value = 0;
      return;
    }

    bannerOpacity.value = withTiming(1, { duration: 240 });
    bannerY.value = withSpring(0, { damping: 14, stiffness: 160 });

    bellTilt.value = withDelay(
      260,
      withRepeat(
        withSequence(
          withTiming(-14, { duration: 110, easing: Easing.ease }),
          withTiming(14, { duration: 110, easing: Easing.ease }),
          withTiming(-8, { duration: 90, easing: Easing.ease }),
          withTiming(0, { duration: 90, easing: Easing.ease }),
          withDelay(1200, withTiming(0, { duration: 10 }))
        ),
        -1,
        false
      )
    );

    qrOpacity.value = withDelay(260, withTiming(1, { duration: 260 }));
    qrY.value = withDelay(260, withSpring(0, { damping: 14, stiffness: 150 }));
  }, [active, bannerOpacity, bannerY, bellTilt, qrOpacity, qrY]);

  const bannerStyle = useAnimatedStyle(() => ({
    opacity: bannerOpacity.value,
    transform: [{ translateY: bannerY.value }],
  }));

  const bellStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${bellTilt.value}deg` }],
  }));

  const qrStyle = useAnimatedStyle(() => ({
    opacity: qrOpacity.value,
    transform: [{ translateY: qrY.value }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.banner, bannerStyle]}>
        <Animated.View style={[styles.bellCircle, bellStyle]}>
          <Bell size={18} color="#FFFFFF" strokeWidth={2.3} />
        </Animated.View>
        <View style={styles.bannerTextWrap}>
          <Text style={styles.bannerTitle}>Parcel ready to claim!</Text>
          <Text style={styles.bannerSub}>PH-1042 arrived at your hub</Text>
        </View>
      </Animated.View>

      <Animated.View style={[styles.qrCard, qrStyle]}>
        <View style={styles.qrBox}>
          <QrCode size={40} color="#0F172A" strokeWidth={2} />
        </View>
        <View style={styles.qrInfo}>
          <Text style={styles.qrTag}>CLAIM PASS</Text>
          <Text style={styles.qrCodeText}>PH-1042</Text>
          <Text style={styles.qrHint}>Show at counter</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  banner: {
    width: 244,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#9A3412',
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  bellCircle: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  bannerSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  qrCard: {
    width: 214,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#0F172A',
    borderRadius: 20,
    padding: 12,
    shadowColor: '#0F172A',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  qrBox: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrInfo: {
    flex: 1,
  },
  qrTag: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#FDBA74',
  },
  qrCodeText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  qrHint: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
});
