import React from 'react';
import { Animated, Text, View } from 'react-native';

export interface ExitToastProps {
  visible: boolean;
  opacity: Animated.Value;
  message?: string;
}

/**
 * Subtle floating pill shown on the first back press when double-back-to-exit is active.
 */
export const ExitToast: React.FC<ExitToastProps> = ({
  visible,
  opacity,
  message = 'Press back again to exit',
}) => {
  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: 84,
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 100,
        opacity,
      }}
    >
      <View
        style={{
          backgroundColor: 'rgba(15, 23, 42, 0.85)',
          paddingHorizontal: 14,
          paddingVertical: 7,
          borderRadius: 999,
        }}
      >
        <Text style={{ color: '#f8fafc', fontSize: 12, fontWeight: '500' }}>{message}</Text>
      </View>
    </Animated.View>
  );
};

export default ExitToast;
