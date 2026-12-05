import React from 'react';
import {
  TouchableOpacity,
  type StyleProp,
  type TouchableOpacityProps,
  type ViewStyle,
} from 'react-native';

export interface AnimatedPressableProps extends Omit<TouchableOpacityProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  opacityTo?: number;
}

export function AnimatedPressable({
  style,
  scaleTo: _scaleTo,
  opacityTo = 0.7,
  ...rest
}: AnimatedPressableProps) {
  return (
    <TouchableOpacity
      activeOpacity={opacityTo}
      {...rest}
      style={style}
    />
  );
}
