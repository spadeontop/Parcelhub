import React from 'react';
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  SlideOutDown,
} from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING, type SlideDirection } from './motion';

export type ScreenTransitionMode = 'none' | 'slide' | 'slideUp';

export interface ScreenTransitionProps {
  transitionKey: string;
  mode?: ScreenTransitionMode;
  direction?: SlideDirection;
  exitSlideDown?: boolean;
  zIndex?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const slideUpIn = SlideInDown.duration(MOTION_DURATION.sheetOpen).easing(
  MOTION_EASING.gcash
);

const slideDownOut = SlideOutDown.duration(MOTION_DURATION.sheetClose).easing(
  MOTION_EASING.gcash
);

const slideRightIn = SlideInRight.duration(MOTION_DURATION.stepSlide).easing(
  MOTION_EASING.gcash
);

const slideLeftIn = SlideInLeft.duration(MOTION_DURATION.stepSlide).easing(
  MOTION_EASING.gcash
);

export function ScreenTransition({
  transitionKey,
  mode = 'none',
  direction = 'forward',
  exitSlideDown = false,
  zIndex,
  style,
  children,
}: ScreenTransitionProps) {
  if (mode === 'none' && !exitSlideDown) {
    return (
      <View
        style={[{ flex: 1, overflow: 'hidden', backgroundColor: 'transparent' }, style]}
      >
        <View key={transitionKey} style={StyleSheet.absoluteFill}>
          {children}
        </View>
      </View>
    );
  }

  const entering =
    mode === 'slideUp'
      ? slideUpIn
      : mode === 'slide'
        ? direction === 'forward'
          ? slideRightIn
          : slideLeftIn
        : undefined;

  const exiting = exitSlideDown ? slideDownOut : undefined;
  const resolvedZIndex = zIndex ?? (exitSlideDown ? 10 : 1);

  return (
    <View
      style={[{ flex: 1, overflow: 'hidden', backgroundColor: 'transparent' }, style]}
    >
      <Animated.View
        key={transitionKey}
        entering={entering}
        exiting={exiting}
        style={[
          StyleSheet.absoluteFill,
          { zIndex: resolvedZIndex, elevation: resolvedZIndex },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}
