import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardMetrics } from '../../hooks/useKeyboardMetrics';
import {
  KeyboardAwareScrollView,
  type KeyboardTargetView,
} from './KeyboardAwareScrollView';

export interface KeyboardAwareModalContainerProps {
  visible: boolean;
  onRequestClose: () => void;
  header: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: number;
}

/**
 * Centered modal wrapper that stays centered and locked at rest, and when the keyboard opens:
 * accounts only for actual remaining keyboard overlap (preventing double-padding on Android),
 * respects the status bar, keeps the header pinned, and scrolls form fields inside the card.
 */
export const KeyboardAwareModalContainer: React.FC<KeyboardAwareModalContainerProps> = ({
  visible,
  onRequestClose,
  header,
  children,
  maxWidth = 360,
}) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { isKeyboardVisible, computeOverlap } = useKeyboardMetrics();

  const backdropRef = useRef<KeyboardTargetView | null>(null);
  const [backdropHeight, setBackdropHeight] = useState(windowHeight);
  const [backdropBottomY, setBackdropBottomY] = useState(windowHeight);

  const measureBackdrop = useCallback(() => {
    backdropRef.current?.measureInWindow((_x, y, _w, h) => {
      if (h > 0) {
        setBackdropHeight(h);
        setBackdropBottomY(y + h);
      }
    });
  }, []);

  useEffect(() => {
    if (visible) {
      const rafId = requestAnimationFrame(measureBackdrop);
      return () => cancelAnimationFrame(rafId);
    }
  }, [visible, isKeyboardVisible, measureBackdrop]);

  const handleBackdropLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const h = e.nativeEvent.layout.height;
      if (h > 0) {
        setBackdropHeight(h);
      }
      measureBackdrop();
    },
    [measureBackdrop],
  );

  const statusBarInset =
    Platform.OS === 'android'
      ? Math.max(insets.top, StatusBar.currentHeight ?? 0)
      : insets.top;

  const topMargin = statusBarInset + 16;
  const overlap = computeOverlap(backdropBottomY, insets.bottom);
  const bottomPadding = isKeyboardVisible
    ? overlap + 12
    : Math.max(insets.bottom + 16, 16);

  const availableHeight = Math.max(220, backdropHeight - topMargin - bottomPadding);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRequestClose}
    >
      <View
        ref={backdropRef}
        onLayout={handleBackdropLayout}
        style={[
          styles.backdrop,
          {
            paddingTop: topMargin,
            paddingBottom: bottomPadding,
          },
        ]}
      >
        {/* Backdrop tap dismisses keyboard without blocking internal ScrollView gestures */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={Keyboard.dismiss}
          accessible={false}
        />

        <View
          style={[
            styles.card,
            {
              maxWidth,
              maxHeight: availableHeight,
            },
          ]}
        >
          {/* Pinned Modal Header */}
          <View style={styles.headerWrap}>{header}</View>

          {/* Scrollable Form Body */}
          <KeyboardAwareScrollView
            fillAvailableSpace={false}
            lockScrollWhenKeyboardClosed
            extraScrollPadding={8}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.bodyContent}
          >
            {children}
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  card: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 28,
    elevation: 10,
    overflow: 'hidden',
  },
  headerWrap: {
    flexShrink: 0,
  },
  bodyContent: {
    paddingTop: 14,
    paddingBottom: 4,
  },
});

export default KeyboardAwareModalContainer;
