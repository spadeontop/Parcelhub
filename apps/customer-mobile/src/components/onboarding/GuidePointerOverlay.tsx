import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

export interface GuideHighlightBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly borderRadius?: number;
}

interface GuidePointerOverlayProps {
  readonly imgWidth: number;
  readonly imgHeight: number;
  readonly ptrX: SharedValue<number>;
  readonly ptrY: SharedValue<number>;
  readonly ptrOpacity: SharedValue<number>;
  readonly ptrPressScale: SharedValue<number>;
  readonly rippleProgress: SharedValue<number>;
  readonly cameraScale: SharedValue<number>;
  readonly accentColor: string;
}

const CURSOR_PATH =
  'M4.5 4.5 L9.8 22.8 C10.1 23.8 11.4 24 12 23.1 L15.2 17.5 L20.8 23.1 C21.3 23.6 22.1 23.6 22.6 23.1 L23.6 22.1 C24.1 21.6 24.1 20.8 23.6 20.3 L18 14.7 L23.5 11.6 C24.4 11.1 24.2 9.7 23.2 9.4 L4.5 4.5 Z';

/**
 * High-contrast dark cursor arrow with white outer halo, target tip dot,
 * and tap-ripple ring. Counter-scaled against camera zoom so it stays crisp
 * and legible over both white and dark UI surfaces.
 */
export const GuidePointerOverlay: React.FC<GuidePointerOverlayProps> = ({
  imgWidth,
  imgHeight,
  ptrX,
  ptrY,
  ptrOpacity,
  ptrPressScale,
  rippleProgress,
  cameraScale,
  accentColor,
}) => {
  const pointerContainerStyle = useAnimatedStyle(() => {
    const invCamera = 1 / Math.max(0.5, cameraScale.value);
    return {
      opacity: ptrOpacity.value,
      transform: [
        { translateX: ptrX.value * imgWidth },
        { translateY: ptrY.value * imgHeight },
        { scale: invCamera * ptrPressScale.value },
      ],
    };
  });

  const rippleStyle = useAnimatedStyle(() => {
    const p = rippleProgress.value;
    const active = p > 0 && p < 1;
    return {
      opacity: active ? (1 - p) * 0.9 : 0,
      transform: [{ scale: 0.35 + p * 1.5 }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.pointerBox, pointerContainerStyle]}
    >
      <Animated.View
        style={[
          styles.ripple,
          { borderColor: accentColor, backgroundColor: `${accentColor}30` },
          rippleStyle,
        ]}
      />
      <View
        style={[
          styles.tipDot,
          { backgroundColor: accentColor },
        ]}
      />
      <View style={styles.cursorSvgWrap}>
        <Svg width={28} height={28} viewBox="0 0 28 28">
          {/* Soft drop shadow */}
          <Path
            d={CURSOR_PATH}
            fill="rgba(15, 23, 42, 0.28)"
            transform="translate(1.4, 2)"
          />
          {/* Crisp white outer halo so dark fill stands out on any background */}
          <Path
            d={CURSOR_PATH}
            fill="#ffffff"
            stroke="#ffffff"
            strokeWidth={3.6}
            strokeLinejoin="round"
          />
          {/* High-contrast dark slate arrow body */}
          <Path
            d={CURSOR_PATH}
            fill="#0f172a"
            stroke="#0f172a"
            strokeWidth={0.6}
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    </Animated.View>
  );
};

interface GuideHighlightOverlayProps {
  readonly box: GuideHighlightBox;
  readonly imgWidth: number;
  readonly imgHeight: number;
  readonly opacity: SharedValue<number>;
  readonly accentColor: string;
}

export const GuideHighlightOverlay: React.FC<GuideHighlightOverlayProps> = ({
  box,
  imgWidth,
  imgHeight,
  opacity,
  accentColor,
}) => {
  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.highlight,
        {
          left: box.x * imgWidth,
          top: box.y * imgHeight,
          width: box.width * imgWidth,
          height: box.height * imgHeight,
          borderRadius: box.borderRadius ?? 8,
          borderColor: accentColor,
          backgroundColor: `${accentColor}14`,
        },
        animStyle,
      ]}
    />
  );
};

const BOX_SIZE = 72;
const CENTER = BOX_SIZE / 2;

const styles = StyleSheet.create({
  pointerBox: {
    position: 'absolute',
    left: -CENTER,
    top: -CENTER,
    width: BOX_SIZE,
    height: BOX_SIZE,
  },
  ripple: {
    position: 'absolute',
    left: CENTER - 16,
    top: CENTER - 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2.5,
  },
  tipDot: {
    position: 'absolute',
    left: CENTER - 4,
    top: CENTER - 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  cursorSvgWrap: {
    position: 'absolute',
    // Aligns SVG cursor tip (4.5, 4.5) to (CENTER, CENTER)
    left: CENTER - 4.5,
    top: CENTER - 4.5,
  },
  highlight: {
    position: 'absolute',
    borderWidth: 2,
  },
});
