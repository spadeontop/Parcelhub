import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  SlideInDown,
  SlideInLeft,
  SlideInRight,
  SlideOutDown,
  SlideOutLeft,
  SlideOutRight,
} from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING, type SlideDirection } from './motion';

export type ScreenTransitionMode = 'none' | 'slide' | 'slideUp';

export interface ScreenTransitionProps {
  transitionKey: string;
  mode?: ScreenTransitionMode;
  direction?: SlideDirection;
  exitSlideDown?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const slideForwardIn = SlideInRight.duration(MOTION_DURATION.sheetOpen).easing(
  MOTION_EASING.gcash
);

const slideForwardOut = SlideOutLeft.duration(MOTION_DURATION.sheetOpen).easing(
  MOTION_EASING.gcash
);

const slideBackwardIn = SlideInLeft.duration(MOTION_DURATION.sheetOpen).easing(
  MOTION_EASING.gcash
);

const slideBackwardOut = SlideOutRight.duration(MOTION_DURATION.sheetOpen).easing(
  MOTION_EASING.gcash
);

const slideUpIn = SlideInDown.duration(MOTION_DURATION.sheetOpen).easing(
  MOTION_EASING.gcash
);

const slideDownOut = SlideOutDown.duration(MOTION_DURATION.sheetClose).easing(
  MOTION_EASING.gcash
);

export function ScreenTransition({
  transitionKey,
  mode = 'none',
  direction = 'forward',
  exitSlideDown = false,
  style,
  children,
}: ScreenTransitionProps) {
  const entering =
    mode === 'none'
      ? undefined
      : mode === 'slideUp'
        ? slideUpIn
        : direction === 'forward'
          ? slideForwardIn
          : slideBackwardIn;

  const exiting = exitSlideDown
    ? slideDownOut
    : mode === 'slide'
      ? direction === 'forward'
        ? slideForwardOut
        : slideBackwardOut
      : undefined;

  return (
    <View style={[{ flex: 1, overflow: 'hidden', backgroundColor: 'transparent' }, style]}>
      <Animated.View
        key={transitionKey}
        entering={entering}
        exiting={exiting}
        style={[
          StyleSheet.absoluteFill,
          { zIndex: exitSlideDown ? 10 : 1, elevation: exitSlideDown ? 10 : 1 },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}
