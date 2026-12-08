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

// Closed silhouette derived from Lucide's 24x24 `Pointer` icon (index tip at 8, 2)
const HAND_SILHOUETTE =
  'M6 14 V4 A2 2 0 0 1 10 4 V9 A2 2 0 0 1 14 9 V10 A2 2 0 0 1 18 10 V11 A2 2 0 1 1 22 11 V14 A8 8 0 0 1 14 22 H12 C9.2 22 7.5 21.14 6.01 19.66 L2.41 16.06 A2 2 0 0 1 5.24 13.24 L6 14 Z';

/**
 * Proportional Lucide-based pointing hand cursor with subtle slate tint,
 * crisp outline, soft shadow, and fingertip tap-ripple. Counter-scaled against
 * camera zoom so its size stays consistent across zoom levels.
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
      opacity: active ? (1 - p) * 0.85 : 0,
      transform: [{ scale: 0.35 + p * 1.45 }],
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
          { borderColor: accentColor, backgroundColor: `${accentColor}26` },
          rippleStyle,
        ]}
      />
      <View
        style={[
          styles.tipHalo,
          {
            backgroundColor: `${accentColor}30`,
            borderColor: `${accentColor}88`,
          },
        ]}
      />
      <View style={styles.handSvgWrap}>
        <Svg width={26} height={26} viewBox="-2 -2 28 28">
          {/* Soft drop shadow for subtle lift off white UI */}
          <Path
            d={HAND_SILHOUETTE}
            fill="rgba(15, 23, 42, 0.18)"
            transform="translate(1.1, 1.6)"
          />
          {/* Subtle white outer halo */}
          <Path
            d={HAND_SILHOUETTE}
            fill="#e2e8f0"
            stroke="#ffffff"
            strokeWidth={3.2}
            strokeLinejoin="round"
          />
          {/* Subtle tinted hand fill + crisp Lucide finger strokes */}
          <Path d={HAND_SILHOUETTE} fill="#f1f5f9" />
          <Path
            d="M10 9.5 V4 a2 2 0 0 0 -4 0 v10"
            fill="none"
            stroke="#1e293b"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M14 10 V9 a2 2 0 0 0 -4 0 v1"
            fill="none"
            stroke="#1e293b"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M18 11 v-1 a2 2 0 0 0 -4 0"
            fill="none"
            stroke="#1e293b"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M18 11 a2 2 0 1 1 4 0 v3 a8 8 0 0 1 -8 8 h-2 c-2.8 0 -4.5 -.86 -5.99 -2.34 l-3.6 -3.6 a2 2 0 0 1 2.83 -2.82 L7 15"
            fill="none"
            stroke="#1e293b"
            strokeWidth={1.75}
            strokeLinecap="round"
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
    borderWidth: 2,
  },
  tipHalo: {
    position: 'absolute',
    left: CENTER - 6,
    top: CENTER - 6,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  handSvgWrap: {
    position: 'absolute',
    // Aligns SVG index fingertip (8, 2 in -2..26 viewBox) to (CENTER, CENTER)
    left: CENTER - 9.3,
    top: CENTER - 3.7,
  },
  highlight: {
    position: 'absolute',
    borderWidth: 2,
  },
});
