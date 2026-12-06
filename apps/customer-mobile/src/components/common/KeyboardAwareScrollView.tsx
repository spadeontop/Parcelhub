import React, {
  type ComponentRef,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardMetrics } from '../../hooks/useKeyboardMetrics';
import { getNativeKeyboardController } from '../../services/keyboardControllerBridge';

export type KeyboardTargetView = ComponentRef<typeof View>;
export type KeyboardScrollViewInstance = ComponentRef<typeof ScrollView>;

interface KeyboardAwareScrollContextValue {
  readonly scrollToTarget: (targetNode: KeyboardTargetView | null, extraClearance?: number) => void;
}

const KeyboardAwareScrollContext = createContext<KeyboardAwareScrollContextValue | null>(null);

export function useKeyboardAwareScroll(): KeyboardAwareScrollContextValue | null {
  return useContext(KeyboardAwareScrollContext);
}

export interface KeyboardAwareScrollViewProps extends ScrollViewProps {
  /** Extra clearance added below the scrollable content while the keyboard is visible. */
  extraScrollPadding?: number;
  /** Keep scroll locked at rest when content fits inside the viewport. */
  lockScrollWhenKeyboardClosed?: boolean;
  /** Optional ref to access the underlying ScrollView. */
  scrollRef?: React.RefObject<KeyboardScrollViewInstance | null>;
  /** Set to false inside auto-sized/maxHeight containers (e.g. centered modals) so Yoga doesn't collapse height to 0. */
  fillAvailableSpace?: boolean;
  /**
   * Set to false when rendered inside a container already positioned above the keyboard
   * (e.g. KeyboardAwareModalContainer) so no extra keyboardHeight padding is added inside the card.
   */
  avoidKeyboardPadding?: boolean;
}

export const KeyboardAwareScrollView: React.FC<KeyboardAwareScrollViewProps> = (props) => {
  const nativeMod = getNativeKeyboardController();
  // Inside modals (avoidKeyboardPadding === false), use our self-contained ScrollView
  // so react-native-keyboard-controller doesn't inject keyboardHeight padding inside the card.
  if (props.avoidKeyboardPadding !== false && nativeMod?.KeyboardAwareScrollView) {
    return <NativeKeyboardAwareScrollViewWrapper nativeMod={nativeMod} {...props} />;
  }
  return <FallbackKeyboardAwareScrollView {...props} />;
};

const NativeKeyboardAwareScrollViewWrapper: React.FC<
  KeyboardAwareScrollViewProps & {
    nativeMod: NonNullable<ReturnType<typeof getNativeKeyboardController>>;
  }
> = ({
  nativeMod,
  children,
  extraScrollPadding = 24,
  lockScrollWhenKeyboardClosed = false,
  scrollRef,
  fillAvailableSpace = true,
  onLayout,
  onContentSizeChange,
  keyboardShouldPersistTaps = 'handled',
  keyboardDismissMode = Platform.OS === 'ios' ? 'interactive' : 'on-drag',
  bounces = false,
  overScrollMode = 'never',
  ...rest
}) => {
  const { isKeyboardVisible } = useKeyboardMetrics();
  const [layoutHeight, setLayoutHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);

  const isOverflowing = layoutHeight > 0 && contentHeight > layoutHeight + 4;
  const scrollEnabled =
    rest.scrollEnabled !== undefined
      ? rest.scrollEnabled
      : !lockScrollWhenKeyboardClosed || isKeyboardVisible || isOverflowing;

  const NativeScroll = nativeMod.KeyboardAwareScrollView;

  return (
    <View
      style={fillAvailableSpace ? styles.container : styles.shrinkContainer}
      onLayout={(e: LayoutChangeEvent) => {
        const h = e.nativeEvent.layout.height;
        if (h > 0) {
          setLayoutHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
        }
        onLayout?.(e);
      }}
    >
      <NativeScroll
        ref={scrollRef}
        bottomOffset={56}
        extraKeyboardSpace={extraScrollPadding}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        keyboardDismissMode={keyboardDismissMode}
        bounces={bounces}
        overScrollMode={overScrollMode}
        onContentSizeChange={(w: number, h: number) => {
          setContentHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
          onContentSizeChange?.(w, h);
        }}
        {...rest}
        scrollEnabled={scrollEnabled}
      >
        {children}
      </NativeScroll>
    </View>
  );
};

const FallbackKeyboardAwareScrollView: React.FC<KeyboardAwareScrollViewProps> = ({
  children,
  contentContainerStyle,
  extraScrollPadding = 32,
  lockScrollWhenKeyboardClosed = false,
  scrollRef,
  fillAvailableSpace = true,
  avoidKeyboardPadding = true,
  onScroll,
  onLayout,
  onContentSizeChange,
  keyboardShouldPersistTaps = 'handled',
  keyboardDismissMode = Platform.OS === 'ios' ? 'interactive' : 'on-drag',
  bounces = false,
  overScrollMode = 'never',
  ...rest
}) => {
  const insets = useSafeAreaInsets();
  const { isKeyboardVisible, keyboardHeight } = useKeyboardMetrics();

  const containerRef = useRef<KeyboardTargetView | null>(null);
  const internalScrollRef = useRef<KeyboardScrollViewInstance | null>(null);
  const scrollOffsetYRef = useRef(0);
  const closedContainerHeightRef = useRef(0);
  const lastFocusedRef = useRef<{ node: KeyboardTargetView | null; clearance: number }>({
    node: null,
    clearance: 40,
  });

  const [layoutHeight, setLayoutHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);

  const setCombinedScrollRef = useCallback(
    (instance: KeyboardScrollViewInstance | null) => {
      internalScrollRef.current = instance;
      if (scrollRef) {
        (scrollRef as React.MutableRefObject<KeyboardScrollViewInstance | null>).current = instance;
      }
    },
    [scrollRef],
  );

  const prevKeyboardVisibleRef = useRef(false);

  // Track exact container height when keyboard is closed, and only clear lastFocusedRef
  // when the keyboard actually transitions from open -> closed (never on layoutHeight changes).
  useEffect(() => {
    if (!isKeyboardVisible && layoutHeight > 0) {
      closedContainerHeightRef.current = Math.max(closedContainerHeightRef.current, layoutHeight);
    }
  }, [isKeyboardVisible, layoutHeight]);

  useEffect(() => {
    if (prevKeyboardVisibleRef.current && !isKeyboardVisible) {
      lastFocusedRef.current = { node: null, clearance: 40 };
    }
    prevKeyboardVisibleRef.current = isKeyboardVisible;
  }, [isKeyboardVisible]);

  // How much the OS already shrank this ScrollView container (e.g. Android adjustResize)
  const osShrunkBy =
    isKeyboardVisible && closedContainerHeightRef.current > 0 && layoutHeight > 0
      ? Math.max(0, closedContainerHeightRef.current - layoutHeight)
      : 0;

  // Remaining portion of this container still covered by the keyboard (0 inside modals or fully resized Android windows)
  const remainingKeyboardCover =
    avoidKeyboardPadding && isKeyboardVisible && keyboardHeight > 0
      ? Math.max(0, Math.round(keyboardHeight - insets.bottom - osShrunkBy))
      : 0;

  // Dynamic bottom padding:
  // - Inside modals (avoidKeyboardPadding=false): 0px (never creates blank white void)
  // - Full screens: remainingKeyboardCover + extraScrollPadding while keyboard is open, 0px at rest
  const dynamicPaddingBottom =
    avoidKeyboardPadding && isKeyboardVisible
      ? remainingKeyboardCover + extraScrollPadding
      : 0;

  /**
   * Coordinate-mismatch-free scroll calculation:
   * Measures BOTH containerRef and targetNode via measureInWindow so any Android status bar
   * or edge-to-edge top offset cancels out completely.
   */
  const scrollToNodeNow = useCallback(
    (targetNode: KeyboardTargetView | null, extraClearance = 40) => {
      if (!targetNode || !containerRef.current || !isKeyboardVisible) return;

      containerRef.current.measureInWindow((_cx, containerY, _cw, containerH) => {
        if (containerH <= 0) return;

        const visibleHeight = Math.max(80, containerH - remainingKeyboardCover);

        targetNode.measureInWindow((_tx, targetY, _tw, targetH) => {
          if (targetH <= 0) return;

          const targetTopInContainer = targetY - containerY;
          const targetBottomInContainer = targetTopInContainer + targetH;
          const clearance = avoidKeyboardPadding ? extraClearance : 16;

          if (targetBottomInContainer + clearance > visibleHeight) {
            const delta = targetBottomInContainer + clearance - visibleHeight;
            internalScrollRef.current?.scrollTo({
              y: Math.max(0, scrollOffsetYRef.current + delta),
              animated: true,
            });
          } else if (targetTopInContainer < 12) {
            const delta = 12 - targetTopInContainer;
            internalScrollRef.current?.scrollTo({
              y: Math.max(0, scrollOffsetYRef.current - delta),
              animated: true,
            });
          }
        });
      });
    },
    [isKeyboardVisible, remainingKeyboardCover, avoidKeyboardPadding],
  );

  // Re-run once keyboard opens or container height settles after OS resize
  useEffect(() => {
    if (!isKeyboardVisible || !lastFocusedRef.current.node) return;
    const { node, clearance } = lastFocusedRef.current;
    const timer = setTimeout(() => {
      scrollToNodeNow(node, clearance);
    }, 80);
    return () => clearTimeout(timer);
  }, [isKeyboardVisible, layoutHeight, remainingKeyboardCover, scrollToNodeNow]);

  const scrollToTarget = useCallback(
    (targetNode: KeyboardTargetView | null, extraClearance = 40) => {
      lastFocusedRef.current = { node: targetNode, clearance: extraClearance };
      if (isKeyboardVisible) {
        requestAnimationFrame(() => {
          scrollToNodeNow(targetNode, extraClearance);
        });
      }
    },
    [isKeyboardVisible, scrollToNodeNow],
  );

  const flattenedContentStyle = StyleSheet.flatten(contentContainerStyle) || {};
  const basePaddingBottom =
    typeof flattenedContentStyle.paddingBottom === 'number'
      ? flattenedContentStyle.paddingBottom
      : 0;

  const isOverflowing = layoutHeight > 0 && contentHeight > layoutHeight + 4;
  const scrollEnabled =
    rest.scrollEnabled !== undefined
      ? rest.scrollEnabled
      : !lockScrollWhenKeyboardClosed || isKeyboardVisible || isOverflowing;

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const h = e.nativeEvent.layout.height;
      if (h > 0) {
        setLayoutHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
        if (!isKeyboardVisible) {
          closedContainerHeightRef.current = h;
        }
      }
      onLayout?.(e);
    },
    [isKeyboardVisible, onLayout],
  );

  const handleContentSizeChange = useCallback(
    (w: number, h: number) => {
      setContentHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
      if (isKeyboardVisible && lastFocusedRef.current.node) {
        const { node, clearance } = lastFocusedRef.current;
        requestAnimationFrame(() => {
          scrollToNodeNow(node, clearance);
        });
      }
      onContentSizeChange?.(w, h);
    },
    [isKeyboardVisible, scrollToNodeNow, onContentSizeChange],
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffsetYRef.current = e.nativeEvent.contentOffset.y;
      onScroll?.(e);
    },
    [onScroll],
  );

  const contextValue = useMemo<KeyboardAwareScrollContextValue>(
    () => ({ scrollToTarget }),
    [scrollToTarget],
  );

  return (
    <KeyboardAwareScrollContext.Provider value={contextValue}>
      <View
        ref={containerRef}
        style={fillAvailableSpace ? styles.container : styles.shrinkContainer}
        onLayout={handleLayout}
      >
        <ScrollView
          ref={setCombinedScrollRef}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          keyboardDismissMode={keyboardDismissMode}
          bounces={bounces}
          overScrollMode={overScrollMode}
          scrollEventThrottle={16}
          onScroll={handleScroll}
          onContentSizeChange={handleContentSizeChange}
          {...rest}
          scrollEnabled={scrollEnabled}
          contentContainerStyle={[
            contentContainerStyle,
            { paddingBottom: basePaddingBottom + dynamicPaddingBottom },
          ]}
        >
          {children}
        </ScrollView>
      </View>
    </KeyboardAwareScrollContext.Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  shrinkContainer: {
    flexShrink: 1,
  },
});

export default KeyboardAwareScrollView;
