import React, { useCallback } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING, MOTION_SPRING } from './motion';

const ReanimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface AnimatedPressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  opacityTo?: number;
}

export function AnimatedPressable({
  style,
  scaleTo = 0.96,
  opacityTo = 0.88,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: AnimatedPressableProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      if (!disabled) {
        scale.value = withTiming(scaleTo, {
          duration: MOTION_DURATION.tap,
          easing: MOTION_EASING.easeOut,
        });
        opacity.value = withTiming(opacityTo, {
          duration: MOTION_DURATION.tap,
          easing: MOTION_EASING.easeOut,
        });
      }
      onPressIn?.(event);
    },
    [disabled, onPressIn, opacity, opacityTo, scale, scaleTo]
  );

  const handlePressOut = useCallback(
    (event: GestureResponderEvent) => {
      scale.value = withSpring(1, MOTION_SPRING.press);
      opacity.value = withTiming(1, { duration: MOTION_DURATION.tap });
      onPressOut?.(event);
    },
    [onPressOut, opacity, scale]
  );

  return (
    <ReanimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[animatedStyle, style]}
    />
  );
}
