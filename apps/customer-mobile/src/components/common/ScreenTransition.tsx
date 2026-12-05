import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  runOnJS,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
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

export function ScreenTransition({
  transitionKey,
  mode = 'none',
  direction = 'forward',
  exitSlideDown = false,
  zIndex,
  style,
  children,
}: ScreenTransitionProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(windowWidth);
  const width = containerWidth || windowWidth;
  const progress = useSharedValue(1);
  const slideDir = useSharedValue(1);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && nextWidth !== containerWidth) {
      setContainerWidth(nextWidth);
    }
  };

  const prevSnapshotRef = useRef<{ key: string; node: React.ReactNode }>({
    key: transitionKey,
    node: children,
  });

  const [exitingSlide, setExitingSlide] = useState<{
    key: string;
    node: React.ReactNode;
  } | null>(null);

  useLayoutEffect(() => {
    const prev = prevSnapshotRef.current;

    if (prev.key !== transitionKey && mode === 'slide') {
      setExitingSlide(prev);
      slideDir.value = direction === 'forward' ? 1 : -1;
      progress.value = 0;
      progress.value = withTiming(
        1,
        {
          duration: MOTION_DURATION.sheetOpen,
          easing: MOTION_EASING.gcash,
        },
        (finished) => {
          if (finished) {
            runOnJS(setExitingSlide)(null);
          }
        }
      );
    } else if (prev.key !== transitionKey) {
      setExitingSlide(null);
      progress.value = 1;
    }

    prevSnapshotRef.current = { key: transitionKey, node: children };
  }, [transitionKey, mode, direction, children, progress, slideDir]);

  const incomingStyle = useAnimatedStyle(() => {
    const offset = (1 - progress.value) * width * slideDir.value;
    return {
      transform: [{ translateX: offset }],
    };
  }, [width]);

  const outgoingStyle = useAnimatedStyle(() => {
    const offset = -progress.value * width * slideDir.value;
    return {
      transform: [{ translateX: offset }],
    };
  }, [width]);

  if (mode === 'slide' || exitingSlide) {
    return (
      <View
        onLayout={handleLayout}
        style={[{ flex: 1, overflow: 'hidden', backgroundColor: 'transparent' }, style]}
      >
        {exitingSlide && (
          <Animated.View
            key={`out-${exitingSlide.key}`}
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, outgoingStyle]}
          >
            {exitingSlide.node}
          </Animated.View>
        )}
        <Animated.View
          key={`in-${transitionKey}`}
          style={[StyleSheet.absoluteFill, incomingStyle]}
        >
          {children}
        </Animated.View>
      </View>
    );
  }

  const resolvedZIndex = zIndex ?? (exitSlideDown ? 10 : 1);

  return (
    <View
      onLayout={handleLayout}
      style={[{ flex: 1, overflow: 'hidden', backgroundColor: 'transparent' }, style]}
    >
      <Animated.View
        key={transitionKey}
        entering={mode === 'slideUp' ? slideUpIn : undefined}
        exiting={exitSlideDown ? slideDownOut : undefined}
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
