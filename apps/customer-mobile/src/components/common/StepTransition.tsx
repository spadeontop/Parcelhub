import React, { useRef } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { SlideInLeft, SlideInRight } from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING, type SlideDirection } from './motion';

export interface StepTransitionProps {
  stepKey: string | number;
  direction: SlideDirection;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function StepTransition({
  stepKey,
  direction,
  style,
  contentStyle,
  children,
}: StepTransitionProps) {
  const prevKeyRef = useRef(stepKey);
  const hasTransitionedRef = useRef(false);

  if (prevKeyRef.current !== stepKey) {
    hasTransitionedRef.current = true;
    prevKeyRef.current = stepKey;
  }

  const entering = !hasTransitionedRef.current
    ? undefined
    : direction === 'forward'
      ? SlideInRight.duration(MOTION_DURATION.stepSlide).easing(MOTION_EASING.gcash)
      : SlideInLeft.duration(MOTION_DURATION.stepSlide).easing(MOTION_EASING.gcash);

  return (
    <View style={style}>
      <Animated.View key={String(stepKey)} entering={entering} style={contentStyle}>
        {children}
      </Animated.View>
    </View>
  );
}
