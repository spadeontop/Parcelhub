import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Keyframe,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING, type SlideDirection } from './motion';

export type ScreenTransitionMode = 'none' | 'fade' | 'slide' | 'slideUp';

export interface ScreenTransitionProps {
  transitionKey: string;
  mode?: ScreenTransitionMode;
  direction?: SlideDirection;
  exitSlideDown?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const fadeIn = new Keyframe({
  0: {
    opacity: 0.2,
  },
  100: {
    opacity: 1,
    easing: MOTION_EASING.standard,
  },
}).duration(MOTION_DURATION.screenFade);

const slideForwardIn = new Keyframe({
  0: {
    opacity: 0.35,
    transform: [{ translateX: 48 }],
  },
  100: {
    opacity: 1,
    transform: [{ translateX: 0 }],
    easing: MOTION_EASING.standard,
  },
}).duration(MOTION_DURATION.stepSlide);

const slideBackwardIn = new Keyframe({
  0: {
    opacity: 0.35,
    transform: [{ translateX: -48 }],
  },
  100: {
    opacity: 1,
    transform: [{ translateX: 0 }],
    easing: MOTION_EASING.standard,
  },
}).duration(MOTION_DURATION.stepSlide);

const slideUpIn = SlideInDown.duration(MOTION_DURATION.sheetOpen).easing(
  MOTION_EASING.easeInOut
);

const slideDownOut = SlideOutDown.duration(MOTION_DURATION.sheetClose).easing(
  MOTION_EASING.easeInOut
);

export function ScreenTransition({
  transitionKey,
  mode = 'fade',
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
        : mode === 'slide'
          ? direction === 'forward'
            ? slideForwardIn
            : slideBackwardIn
          : fadeIn;

  return (
    <View style={[{ flex: 1, overflow: 'hidden', backgroundColor: '#f8fafc' }, style]}>
      <Animated.View
        key={transitionKey}
        entering={entering}
        exiting={exitSlideDown ? slideDownOut : undefined}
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
