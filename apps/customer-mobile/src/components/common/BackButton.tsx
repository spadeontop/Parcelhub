import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { ArrowLeftIcon } from './Icons';
import { AnimatedPressable } from './AnimatedPressable';

export interface BackButtonProps {
  /** Callback invoked when the back button is pressed. */
  onPress: () => void;
  /** Icon size in pixels. Defaults to 22 (matching User Profile). */
  size?: number;
  /** Icon stroke color. Defaults to '#1f2937'. */
  color?: string;
  /** Custom accessibility label for screen readers. Defaults to 'Back'. */
  accessibilityLabel?: string;
  /** Disables the button when true. */
  disabled?: boolean;
  /** Optional NativeWind className applied to the wrapper. */
  className?: string;
  /** Optional inline style applied to the wrapper. */
  style?: StyleProp<ViewStyle>;
  /** Optional testID for automated testing. */
  testID?: string;
}

export const BackButton: React.FC<BackButtonProps> = ({
  onPress,
  size = 22,
  color = '#1f2937',
  accessibilityLabel = 'Back',
  disabled = false,
  style,
  testID,
}) => {
  return (
    <AnimatedPressable
      scaleTo={0.9}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={[{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }, style]}
      testID={testID}
    >
      <ArrowLeftIcon size={size} color={color} />
    </AnimatedPressable>
  );
};

export default BackButton;

