import React from 'react';
import { View, Text, StyleProp, ViewStyle } from 'react-native';
import { BackspaceIcon } from './Icons';
import { AnimatedPressable } from './AnimatedPressable';

export interface NumericKeypadProps {
  onPressDigit: (digit: string) => void;
  onPressBackspace: () => void;
  onPressClear?: () => void;
  disabled?: boolean;
  clearLabel?: string;
  layout?: 'phone' | 'numpad';
  style?: StyleProp<ViewStyle>;
  className?: string;
  testID?: string;
}

const PHONE_ROWS: readonly (readonly string[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

const NUMPAD_ROWS: readonly (readonly string[])[] = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
];

const DIGIT_KEY_STYLE: ViewStyle = {
  width: 64,
  height: 64,
  borderRadius: 32,
  borderWidth: 1,
  borderColor: '#e2e8f0',
  backgroundColor: '#ffffff',
  alignItems: 'center',
  justifyContent: 'center',
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.05,
  shadowRadius: 1,
  elevation: 1,
};

const ACTION_KEY_STYLE: ViewStyle = {
  width: 64,
  height: 64,
  borderRadius: 32,
  alignItems: 'center',
  justifyContent: 'center',
};

export const NumericKeypad: React.FC<NumericKeypadProps> = ({
  onPressDigit,
  onPressBackspace,
  onPressClear,
  disabled = false,
  clearLabel = 'Clear',
  layout = 'phone',
  style,
  className = '',
  testID,
}) => {
  const digitRows = layout === 'numpad' ? NUMPAD_ROWS : PHONE_ROWS;

  return (
    <View
      className={`w-full max-w-[280px] self-center ${className}`.trim()}
      style={style}
      testID={testID}
    >
      {digitRows.map((row, rowIndex) => (
        <View key={rowIndex} className="flex-row justify-between mb-[14px]">
          {row.map((digit) => (
            <AnimatedPressable
              key={digit}
              scaleTo={0.92}
              disabled={disabled}
              onPress={() => onPressDigit(digit)}
              style={[DIGIT_KEY_STYLE, disabled ? { opacity: 0.5 } : undefined]}
              accessibilityRole="button"
              accessibilityLabel={digit}
              testID={testID ? `${testID}-digit-${digit}` : undefined}
            >
              <Text className="text-[#1e293b] text-[20px] font-bold leading-7">{digit}</Text>
            </AnimatedPressable>
          ))}
        </View>
      ))}

      <View className="flex-row justify-between mb-1">
        {onPressClear ? (
          <AnimatedPressable
            scaleTo={0.92}
            disabled={disabled}
            onPress={onPressClear}
            style={[ACTION_KEY_STYLE, disabled ? { opacity: 0.5 } : undefined]}
            accessibilityRole="button"
            accessibilityLabel={clearLabel}
            testID={testID ? `${testID}-clear` : undefined}
          >
            <Text className="text-[#64748b] text-[12px] font-semibold">{clearLabel}</Text>
          </AnimatedPressable>
        ) : (
          <View className="w-16 h-16" />
        )}

        <AnimatedPressable
          scaleTo={0.92}
          disabled={disabled}
          onPress={() => onPressDigit('0')}
          style={[DIGIT_KEY_STYLE, disabled ? { opacity: 0.5 } : undefined]}
          accessibilityRole="button"
          accessibilityLabel="0"
          testID={testID ? `${testID}-digit-0` : undefined}
        >
          <Text className="text-[#1e293b] text-[20px] font-bold leading-7">0</Text>
        </AnimatedPressable>

        <AnimatedPressable
          scaleTo={0.92}
          disabled={disabled}
          onPress={onPressBackspace}
          style={[ACTION_KEY_STYLE, disabled ? { opacity: 0.5 } : undefined]}
          accessibilityRole="button"
          accessibilityLabel="Backspace"
          testID={testID ? `${testID}-backspace` : undefined}
        >
          <BackspaceIcon size={24} color="#64748B" />
        </AnimatedPressable>
      </View>
    </View>
  );
};

export default NumericKeypad;
