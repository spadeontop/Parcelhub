import React from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardMetrics } from '../../hooks/useKeyboardMetrics';
import { KeyboardAwareScrollView } from './KeyboardAwareScrollView';

export interface KeyboardAwareModalContainerProps {
  visible: boolean;
  onRequestClose: () => void;
  header: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: number;
}

/**
 * Centered modal wrapper that stays locked at rest, and when the keyboard opens:
 * lifts cleanly above the keyboard, caps card height to the visible viewport,
 * keeps the header pinned, and makes form fields scrollable inside the card.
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
  const { isKeyboardVisible, keyboardHeight } = useKeyboardMetrics();

  const topMargin = Math.max(insets.top + 12, 16);
  const bottomPadding = isKeyboardVisible
    ? Math.max(keyboardHeight + 12, 16)
    : Math.max(insets.bottom + 16, 16);

  const availableHeight = Math.max(220, windowHeight - topMargin - bottomPadding);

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
