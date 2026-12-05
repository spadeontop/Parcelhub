import { useCallback, useEffect, useState } from 'react';
import { Keyboard, Platform, type KeyboardEvent } from 'react-native';

export interface KeyboardMetrics {
  readonly isKeyboardVisible: boolean;
  readonly keyboardHeight: number;
  readonly keyboardTopY: number;
  readonly animationDuration: number;
  readonly computeOverlap: (containerBottomY: number, fallbackBottomInset?: number) => number;
}

/**
 * Pure React Native keyboard metrics hook compatible with Expo Go,
 * standalone Android APK (including Android 15+ edge-to-edge), and iOS.
 */
export function useKeyboardMetrics(): KeyboardMetrics {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [keyboardTopY, setKeyboardTopY] = useState(0);
  const [animationDuration, setAnimationDuration] = useState(220);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const handleShow = (event: KeyboardEvent) => {
      const coords = event.endCoordinates;
      setIsKeyboardVisible(true);
      setKeyboardHeight(coords?.height ?? 0);
      setKeyboardTopY(coords?.screenY ?? 0);
      setAnimationDuration(event.duration || 220);
    };

    const handleHide = (event: KeyboardEvent) => {
      setIsKeyboardVisible(false);
      setKeyboardHeight(0);
      setKeyboardTopY(0);
      setAnimationDuration(event.duration || 200);
    };

    const handleFrameChange = (event: KeyboardEvent) => {
      const coords = event.endCoordinates;
      if (!coords) return;
      if (coords.height > 0) {
        setIsKeyboardVisible(true);
        setKeyboardHeight(coords.height);
        setKeyboardTopY(coords.screenY ?? 0);
      }
    };

    const showSub = Keyboard.addListener(showEvent, handleShow);
    const hideSub = Keyboard.addListener(hideEvent, handleHide);
    const frameSub = Keyboard.addListener('keyboardDidChangeFrame', handleFrameChange);

    return () => {
      showSub.remove();
      hideSub.remove();
      frameSub.remove();
    };
  }, []);

  const computeOverlap = useCallback(
    (containerBottomY: number, fallbackBottomInset = 0): number => {
      if (!isKeyboardVisible || keyboardHeight <= 0) {
        return 0;
      }

      if (keyboardTopY > 0 && containerBottomY > 0) {
        return Math.max(0, Math.round(containerBottomY - keyboardTopY));
      }

      return Math.max(0, Math.round(keyboardHeight - fallbackBottomInset));
    },
    [isKeyboardVisible, keyboardHeight, keyboardTopY],
  );

  return {
    isKeyboardVisible,
    keyboardHeight,
    keyboardTopY,
    animationDuration,
    computeOverlap,
  };
}
