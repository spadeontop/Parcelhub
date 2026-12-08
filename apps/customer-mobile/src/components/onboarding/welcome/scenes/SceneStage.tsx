import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

interface SceneStageProps {
  backgroundColor: string;
  accentColor: string;
  active: boolean;
  children: React.ReactNode;
}

/**
 * Shared Kurzgesagt-style geometric stage canvas:
 * soft flat backdrop, subtle floating ambient orbs, and a clean 280x230 viewport
 * so every slide shares the same visual rhythm and proportions.
 */
export function SceneStage({
  backgroundColor,
  accentColor,
  active,
  children,
}: SceneStageProps) {
  const drift = useSharedValue(0);

  useEffect(() => {
    if (active) {
      drift.value = withRepeat(
        withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
    } else {
      drift.value = 0;
    }
  }, [active, drift]);

  const orbTopStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: drift.value * -8 },
      { translateX: drift.value * 5 },
    ],
  }));

  const orbBottomStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: drift.value * 7 },
      { translateX: drift.value * -6 },
    ],
  }));

  return (
    <View style={[styles.stage, { backgroundColor }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.orbLarge,
          { backgroundColor: accentColor, opacity: 0.1 },
          orbTopStyle,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.orbSmall,
          { backgroundColor: accentColor, opacity: 0.14 },
          orbBottomStyle,
        ]}
      />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    maxWidth: 320,
    height: 236,
    borderRadius: 28,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.06)',
  },
  orbLarge: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 74,
    top: -36,
    right: -28,
  },
  orbSmall: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    bottom: -24,
    left: -20,
  },
  content: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
