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
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardMetrics } from '../../hooks/useKeyboardMetrics';
import { getNativeKeyboardController } from '../../services/keyboardControllerBridge';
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

const MODAL_EASING = Easing.out(Easing.cubic);

/**
 * Centered modal wrapper with a stable fixed maxHeight (never resizes on keyboard toggle)
 * and a GPU-composited translateY shift so opening/closing the keyboard is smooth with zero jitter.
 */
export const KeyboardAwareModalContainer: React.FC<KeyboardAwareModalContainerProps> = (props) => {
  const nativeMod = getNativeKeyboardController();
  if (nativeMod?.useReanimatedKeyboardAnimation) {
    return <NativeKeyboardAwareModalContainer nativeMod={nativeMod} {...props} />;
  }
  return <FallbackKeyboardAwareModalContainer {...props} />;
};

const NativeKeyboardAwareModalContainer: React.FC<
  KeyboardAwareModalContainerProps & {
    nativeMod: NonNullable<ReturnType<typeof getNativeKeyboardController>>;
  }
> = ({ nativeMod, visible, onRequestClose, header, children, maxWidth = 360 }) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { height: keyboardHeightSV } = nativeMod.useReanimatedKeyboardAnimation();
  const [cardHeight, setCardHeight] = useState(0);

  const statusBarInset =
    Platform.OS === 'android'
      ? Math.max(insets.top, StatusBar.currentHeight ?? 0)
      : insets.top;

  const topMargin = statusBarInset + 16;
  const bottomMargin = Math.max(insets.bottom + 16, 16);
  const stableMaxHeight = Math.min(Math.round(windowHeight * 0.56), 460);

  const animatedCardStyle = useAnimatedStyle(() => {
    // keyboardHeightSV.value is 0 when closed and negative (e.g. -300) when open
    const kbHeight = Math.abs(keyboardHeightSV.value);
    if (kbHeight <= 0 || cardHeight <= 0) {
      return { transform: [{ translateY: 0 }] };
    }
    const centeredCardTop = (windowHeight - cardHeight) / 2;
    const centeredCardBottom = centeredCardTop + cardHeight;
    const desiredBottom = windowHeight - kbHeight - 12;
    if (centeredCardBottom <= desiredBottom) {
      return { transform: [{ translateY: 0 }] };
    }
    const neededShift = centeredCardBottom - desiredBottom;
    const maxUpwardShift = Math.max(0, centeredCardTop - topMargin);
    return {
      transform: [{ translateY: -Math.min(neededShift, maxUpwardShift) }],
    };
  }, [cardHeight, windowHeight, topMargin]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onRequestClose}
    >
      <View
        style={[
          styles.backdrop,
          {
            paddingTop: topMargin,
            paddingBottom: bottomMargin,
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={Keyboard.dismiss}
          accessible={false}
        />

        <Animated.View
          onLayout={(e: LayoutChangeEvent) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0) setCardHeight(h);
          }}
          style={[
            styles.card,
            { maxWidth, maxHeight: stableMaxHeight },
            animatedCardStyle,
          ]}
        >
          <View style={styles.headerWrap}>{header}</View>
          <KeyboardAwareScrollView
            fillAvailableSpace={false}
            avoidKeyboardPadding={false}
            lockScrollWhenKeyboardClosed
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.bodyContent}
          >
            {children}
          </KeyboardAwareScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const FallbackKeyboardAwareModalContainer: React.FC<KeyboardAwareModalContainerProps> = ({
  visible,
  onRequestClose,
  header,
  children,
  maxWidth = 360,
}) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { isKeyboardVisible, keyboardTopY, animationDuration, computeOverlap } =
    useKeyboardMetrics();

  const backdropRef = useRef<KeyboardTargetView | null>(null);
  const [backdropBottomY, setBackdropBottomY] = useState(windowHeight);
  const [cardHeight, setCardHeight] = useState(0);

  const measureBackdrop = useCallback(() => {
    backdropRef.current?.measureInWindow((_x, y, _w, h) => {
      if (h > 0) {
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

  const statusBarInset =
    Platform.OS === 'android'
      ? Math.max(insets.top, StatusBar.currentHeight ?? 0)
      : insets.top;

  const isAndroid = Platform.OS === 'android';
  const topMargin = statusBarInset + 16;
  const bottomMargin = Math.max(insets.bottom + 16, 16);

  // Stable fixed maxHeight so the modal never stretches/resizes while moving
  const stableMaxHeight = Math.min(Math.round(windowHeight * 0.56), 460);

  // On Android, <Modal> already resizes natively above the keyboard; only apply translateY on iOS
  const overlap = computeOverlap(backdropBottomY, insets.bottom);
  let targetTranslateY = 0;

  if (Platform.OS === 'ios' && isKeyboardVisible && overlap > 0 && cardHeight > 0) {
    const centeredCardTop = (backdropBottomY - cardHeight) / 2;
    const centeredCardBottom = centeredCardTop + cardHeight;
    const desiredBottom = (keyboardTopY > 0 ? keyboardTopY : backdropBottomY - overlap) - 12;

    if (centeredCardBottom > desiredBottom) {
      const neededShift = centeredCardBottom - desiredBottom;
      const maxUpwardShift = Math.max(0, centeredCardTop - topMargin);
      targetTranslateY = -Math.min(neededShift, maxUpwardShift);
    }
  }

  const translateY = useSharedValue(0);

  useEffect(() => {
    const duration = Math.min(Math.max(animationDuration || 220, 160), 280);
    translateY.value = withTiming(targetTranslateY, {
      duration,
      easing: MODAL_EASING,
    });
  }, [targetTranslateY, animationDuration, translateY]);

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const handleCardLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) {
      setCardHeight(h);
    }
  }, []);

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
        onLayout={measureBackdrop}
        style={[
          styles.backdrop,
          {
            justifyContent: isAndroid && isKeyboardVisible ? 'flex-start' : 'center',
            paddingTop: isAndroid && isKeyboardVisible ? topMargin + 16 : topMargin,
            paddingBottom: bottomMargin,
          },
        ]}
      >
        {/* Backdrop tap dismisses keyboard without blocking internal ScrollView gestures */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={Keyboard.dismiss}
          accessible={false}
        />

        <Animated.View
          onLayout={handleCardLayout}
          style={[
            styles.card,
            {
              maxWidth,
              maxHeight: stableMaxHeight,
            },
            animatedCardStyle,
          ]}
        >
          {/* Pinned Modal Header */}
          <View style={styles.headerWrap}>{header}</View>

          {/* Scrollable Form Body */}
          <KeyboardAwareScrollView
            fillAvailableSpace={false}
            avoidKeyboardPadding={false}
            lockScrollWhenKeyboardClosed
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.bodyContent}
          >
            {children}
          </KeyboardAwareScrollView>
        </Animated.View>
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
