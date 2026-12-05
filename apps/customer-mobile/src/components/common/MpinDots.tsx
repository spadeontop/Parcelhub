import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { MOTION_SPRING } from './motion';

export const MPIN_LENGTH = 4;

function AnimatedDot({ filled }: { filled: boolean }) {
  const scale = useSharedValue(filled ? 1.15 : 1);

  useEffect(() => {
    scale.value = withSpring(filled ? 1.15 : 1, MOTION_SPRING.pop);
  }, [filled, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.dot, filled && styles.filled, animatedStyle]} />
  );
}

export function MpinDots({ filledCount, style }: { filledCount: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View accessible accessibilityLabel={`${filledCount} of ${MPIN_LENGTH} digits entered`} style={[styles.row, style]}>
      {Array.from({ length: MPIN_LENGTH }, (_, index) => (
        <AnimatedDot key={index} filled={index < filledCount} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  dot: { width: 15, height: 15, borderRadius: 8, backgroundColor: '#cbd5e1' },
  filled: { backgroundColor: '#2563eb' },
});
