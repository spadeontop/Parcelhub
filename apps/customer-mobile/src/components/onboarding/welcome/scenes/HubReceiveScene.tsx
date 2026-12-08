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
import { Package, Store, Truck } from 'lucide-react-native';

interface SceneProps {
  active: boolean;
}

/**
 * Slide 3: "We receive it on your behalf"
 * Courier parcel glides across a dashed track into the Parcelhub building ->
 * hub badge pulses with a "Safe at Hub" confirmation pill.
 */
export function HubReceiveScene({ active }: SceneProps) {
  const parcelX = useSharedValue(-64);
  const parcelScale = useSharedValue(0.85);
  const hubScale = useSharedValue(0.9);
  const stampOpacity = useSharedValue(0);
  const stampY = useSharedValue(10);

  useEffect(() => {
    if (!active) {
      parcelX.value = -64;
      parcelScale.value = 0.85;
      hubScale.value = 0.9;
      stampOpacity.value = 0;
      stampY.value = 10;
      return;
    }

    hubScale.value = withSpring(1, { damping: 14, stiffness: 150 });
    parcelScale.value = withSpring(1, { damping: 14, stiffness: 150 });
    parcelX.value = withDelay(
      140,
      withRepeat(
        withSequence(
          withTiming(18, { duration: 1100, easing: Easing.out(Easing.cubic) }),
          withDelay(700, withTiming(-64, { duration: 0 }))
        ),
        -1,
        false
      )
    );

    stampOpacity.value = withDelay(450, withTiming(1, { duration: 260 }));
    stampY.value = withDelay(450, withSpring(0, { damping: 14, stiffness: 150 }));
  }, [active, hubScale, parcelScale, parcelX, stampOpacity, stampY]);

  const parcelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: parcelX.value }, { scale: parcelScale.value }],
  }));

  const hubStyle = useAnimatedStyle(() => ({
    transform: [{ scale: hubScale.value }],
  }));

  const stampStyle = useAnimatedStyle(() => ({
    opacity: stampOpacity.value,
    transform: [{ translateY: stampY.value }],
  }));

  return (
    <View style={styles.wrap}>
      <View style={styles.lane}>
        <View style={styles.courierDot}>
          <Truck size={18} color="#7C3AED" strokeWidth={2.2} />
        </View>

        <View style={styles.trackLine} />

        <Animated.View style={[styles.movingParcel, parcelStyle]}>
          <Package size={18} color="#FFFFFF" strokeWidth={2.3} />
        </Animated.View>

        <Animated.View style={[styles.hubCard, hubStyle]}>
          <View style={styles.hubRoof} />
          <View style={styles.hubIconWrap}>
            <Store size={26} color="#FFFFFF" strokeWidth={2.2} />
          </View>
          <Text style={styles.hubLabel}>PARCELHUB</Text>
        </Animated.View>
      </View>

      <Animated.View style={[styles.stampPill, stampStyle]}>
        <View style={styles.stampDot} />
        <Text style={styles.stampText}>Received & logged safely</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  lane: {
    width: 256,
    height: 112,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  courierDot: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5B21B6',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
    zIndex: 2,
  },
  trackLine: {
    position: 'absolute',
    left: 52,
    right: 98,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#DDD6FE',
  },
  movingParcel: {
    position: 'absolute',
    left: '44%',
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6D28D9',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    zIndex: 3,
  },
  hubCard: {
    width: 96,
    height: 104,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 6,
    shadowColor: '#4C1D95',
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
    zIndex: 4,
  },
  hubRoof: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 6,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: '#7C3AED',
  },
  hubIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  hubLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#4C1D95',
  },
  stampPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    shadowColor: '#4C1D95',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  stampDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  stampText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
});
