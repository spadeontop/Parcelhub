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
import { Check, ShieldCheck, Wallet } from 'lucide-react-native';

interface SceneProps {
  active: boolean;
}

/**
 * Slide 2: "Leave payment to us"
 * Wallet card slides in -> coin drops from above -> green verified shield pops & pulses.
 */
export function PaymentScene({ active }: SceneProps) {
  const cardScale = useSharedValue(0.88);
  const cardOpacity = useSharedValue(0);
  const coinY = useSharedValue(-36);
  const coinOpacity = useSharedValue(0);
  const checkScale = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!active) {
      cardScale.value = 0.88;
      cardOpacity.value = 0;
      coinY.value = -36;
      coinOpacity.value = 0;
      checkScale.value = 0;
      pulse.value = 1;
      return;
    }

    cardOpacity.value = withTiming(1, { duration: 240 });
    cardScale.value = withSpring(1, { damping: 14, stiffness: 150 });

    coinOpacity.value = withDelay(180, withTiming(1, { duration: 220 }));
    coinY.value = withDelay(180, withSpring(0, { damping: 12, stiffness: 140 }));

    checkScale.value = withDelay(420, withSpring(1, { damping: 11, stiffness: 180 }));
    pulse.value = withDelay(
      680,
      withRepeat(
        withSequence(
          withTiming(1.08, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );
  }, [active, cardOpacity, cardScale, checkScale, coinOpacity, coinY, pulse]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));

  const coinStyle = useAnimatedStyle(() => ({
    opacity: coinOpacity.value,
    transform: [{ translateY: coinY.value }],
  }));

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value * pulse.value }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.coinBadge, coinStyle]}>
        <Text style={styles.pesoSign}>₱</Text>
      </Animated.View>

      <Animated.View style={[styles.card, cardStyle]}>
        <View style={styles.cardTop}>
          <View style={styles.walletPill}>
            <Wallet size={16} color="#059669" strokeWidth={2.3} />
            <Text style={styles.walletLabel}>COD Covered</Text>
          </View>
          <ShieldCheck size={18} color="#10B981" />
        </View>

        <Text style={styles.amount}>₱450.00</Text>
        <Text style={styles.subtext}>Rider paid by Parcelhub on arrival</Text>

        <View style={styles.barRow}>
          <View style={styles.barFill} />
        </View>
      </Animated.View>

      <Animated.View style={[styles.verifiedBadge, checkStyle]}>
        <Check size={20} color="#FFFFFF" strokeWidth={3} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F59E0B',
    borderWidth: 3,
    borderColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: -14,
    zIndex: 2,
    shadowColor: '#D97706',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  pesoSign: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  card: {
    width: 228,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 16,
    shadowColor: '#064E3B',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  walletLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  amount: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  subtext: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 12,
  },
  barRow: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 3,
  },
  verifiedBadge: {
    position: 'absolute',
    right: -10,
    bottom: -10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#059669',
    borderWidth: 3,
    borderColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#059669',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
});
