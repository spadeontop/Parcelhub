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
}

export const KeyboardAwareScrollView: React.FC<KeyboardAwareScrollViewProps> = ({
  children,
  contentContainerStyle,
  extraScrollPadding = 24,
  lockScrollWhenKeyboardClosed = false,
  scrollRef,
  fillAvailableSpace = true,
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
  const { isKeyboardVisible, keyboardTopY, computeOverlap } = useKeyboardMetrics();

  const containerRef = useRef<KeyboardTargetView | null>(null);
  const internalScrollRef = useRef<KeyboardScrollViewInstance | null>(null);
  const scrollOffsetYRef = useRef(0);
  const lastFocusedRef = useRef<{ node: KeyboardTargetView | null; clearance: number }>({
    node: null,
    clearance: 36,
  });

  const [containerBottomY, setContainerBottomY] = useState(0);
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

  const measureContainer = useCallback(() => {
    containerRef.current?.measureInWindow((_x, y, _w, h) => {
      if (h > 0) {
        setContainerBottomY(y + h);
      }
    });
  }, []);

  useEffect(() => {
    if (isKeyboardVisible) {
      measureContainer();
    } else {
      lastFocusedRef.current = { node: null, clearance: 36 };
    }
  }, [isKeyboardVisible, measureContainer]);

  const scrollToNodeNow = useCallback(
    (targetNode: KeyboardTargetView | null, extraClearance = 36) => {
      if (!targetNode || !isKeyboardVisible || keyboardTopY <= 0) return;

      targetNode.measureInWindow((_x, y, _w, h) => {
        if (h <= 0) return;
        const targetBottom = y + h + extraClearance;
        if (targetBottom > keyboardTopY) {
          const delta = targetBottom - keyboardTopY;
          internalScrollRef.current?.scrollTo({
            y: Math.max(0, scrollOffsetYRef.current + delta),
            animated: true,
          });
        }
      });
    },
    [isKeyboardVisible, keyboardTopY],
  );

  // Re-run auto-scroll on the very next frame once keyboardTopY settles
  useEffect(() => {
    if (!isKeyboardVisible || keyboardTopY <= 0 || !lastFocusedRef.current.node) return;
    const { node, clearance } = lastFocusedRef.current;
    const rafId = requestAnimationFrame(() => {
      scrollToNodeNow(node, clearance);
    });
    return () => cancelAnimationFrame(rafId);
  }, [isKeyboardVisible, keyboardTopY, scrollToNodeNow]);

  const scrollToTarget = useCallback(
    (targetNode: KeyboardTargetView | null, extraClearance = 36) => {
      lastFocusedRef.current = { node: targetNode, clearance: extraClearance };
      if (isKeyboardVisible && keyboardTopY > 0) {
        scrollToNodeNow(targetNode, extraClearance);
      }
    },
    [isKeyboardVisible, keyboardTopY, scrollToNodeNow],
  );

  const overlap = computeOverlap(containerBottomY, insets.bottom);
  const dynamicPaddingBottom = isKeyboardVisible ? overlap + extraScrollPadding : 0;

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
      setLayoutHeight(e.nativeEvent.layout.height);
      measureContainer();
      onLayout?.(e);
    },
    [measureContainer, onLayout],
  );

  const handleContentSizeChange = useCallback(
    (w: number, h: number) => {
      setContentHeight(h);
      onContentSizeChange?.(w, h);
    },
    [onContentSizeChange],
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
