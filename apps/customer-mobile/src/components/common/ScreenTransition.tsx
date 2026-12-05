import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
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

interface SlideSnapshot {
  key: string;
  node: React.ReactNode;
}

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

  // Tracks the committed active slide so we can detect a pending slide
  // synchronously during render (preventing a 1-frame flash at translateX: 0).
  const [committedSlide, setCommittedSlide] = useState<SlideSnapshot>({
    key: transitionKey,
    node: children,
  });
  const [exitingSlide, setExitingSlide] = useState<SlideSnapshot | null>(null);

  // Always keep the latest rendered node for the committed key so if it exits
  // on the next transition, we freeze its most recent element.
  const latestNodeRef = useRef<SlideSnapshot>({ key: transitionKey, node: children });
  if (latestNodeRef.current.key === transitionKey) {
    latestNodeRef.current = { key: transitionKey, node: children };
  }

  const clearExitingIfCurrent = useCallback((expectedKey: string) => {
    setExitingSlide((prev) => (prev && prev.key !== expectedKey ? null : prev));
  }, []);

  const isPendingSlide =
    committedSlide.key !== transitionKey && mode === 'slide';

  useLayoutEffect(() => {
    if (committedSlide.key !== transitionKey) {
      if (mode === 'slide') {
        const outgoing: SlideSnapshot =
          latestNodeRef.current.key === committedSlide.key
            ? latestNodeRef.current
            : committedSlide;
        setExitingSlide(outgoing);
        setCommittedSlide({ key: transitionKey, node: children });
        latestNodeRef.current = { key: transitionKey, node: children };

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
              runOnJS(clearExitingIfCurrent)(transitionKey);
            }
          }
        );
      } else {
        setExitingSlide(null);
        setCommittedSlide({ key: transitionKey, node: children });
        latestNodeRef.current = { key: transitionKey, node: children };
        progress.value = 1;
      }
    }
  }, [
    transitionKey,
    mode,
    direction,
    children,
    committedSlide,
    progress,
    slideDir,
    clearExitingIfCurrent,
  ]);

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

  // Use the sheet/modal entering-exiting path only when explicitly sliding up or
  // configured as a dismissible sheet without an active horizontal slide.
  const useSheetBranch =
    !isPendingSlide && !exitingSlide && (mode === 'slideUp' || exitSlideDown);

  if (useSheetBranch) {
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

  // Unified horizontal slide / steady-state container with stable keys:
  // Each screen keeps `key={screenKey}` across steady -> outgoing and
  // pending -> incoming -> steady so React never unmounts or resets it mid-slide.
  const pendingOffset = width * (direction === 'forward' ? 1 : -1);
  const activeOutgoing = isPendingSlide
    ? { key: committedSlide.key, node: latestNodeRef.current.key === committedSlide.key ? latestNodeRef.current.node : committedSlide.node }
    : exitingSlide && exitingSlide.key !== transitionKey
      ? exitingSlide
      : null;

  return (
    <View
      onLayout={handleLayout}
      style={[{ flex: 1, overflow: 'hidden', backgroundColor: 'transparent' }, style]}
    >
      {activeOutgoing && (
        <Animated.View
          key={activeOutgoing.key}
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            isPendingSlide ? { transform: [{ translateX: 0 }] } : outgoingStyle,
          ]}
        >
          {activeOutgoing.node}
        </Animated.View>
      )}
      <Animated.View
        key={transitionKey}
        style={[
          StyleSheet.absoluteFill,
          isPendingSlide
            ? { transform: [{ translateX: pendingOffset }] }
            : incomingStyle,
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}
