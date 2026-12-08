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

/**
 * Renders the animated pointing hand and tap-ripple ring in image space,
 * counter-scaled against the camera zoom so the cursor stays crisp and
 * consistently sized on screen while remaining locked to the target button.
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
      transform: [{ scale: 0.3 + p * 1.45 }],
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
      <View style={styles.handSvgWrap}>
        <Svg width={30} height={34} viewBox="0 0 30 34">
          {/* Soft drop silhouette for contrast on white UI */}
          <Path
            d="M8.5 2.5 C7.1 2.5 6 3.6 6 5 V15.2 L4.2 13.7 C3.1 12.8 1.5 13.1 0.8 14.3 C0.2 15.3 0.4 16.6 1.3 17.4 L7.7 23.6 C9.1 25 11 25.8 13 25.8 H18.5 C21.8 25.8 24.5 23.1 24.5 19.8 V13.2 C24.5 11.9 23.5 10.9 22.2 10.9 C21.6 10.9 21 11.1 20.6 11.5 C20.4 10.4 19.4 9.6 18.2 9.6 C17.5 9.6 16.9 9.9 16.5 10.4 C16.2 9.4 15.3 8.7 14.2 8.7 C13.5 8.7 12.8 9 12.4 9.5 V5 C12.4 3.6 11.3 2.5 9.9 2.5 H8.5 Z"
            fill="rgba(15, 23, 42, 0.22)"
            transform="translate(1.2, 1.8)"
          />
          {/* Pointing hand (fingertip at x=9, y=2.5) */}
          <Path
            d="M8.5 2.5 C7.1 2.5 6 3.6 6 5 V15.2 L4.2 13.7 C3.1 12.8 1.5 13.1 0.8 14.3 C0.2 15.3 0.4 16.6 1.3 17.4 L7.7 23.6 C9.1 25 11 25.8 13 25.8 H18.5 C21.8 25.8 24.5 23.1 24.5 19.8 V13.2 C24.5 11.9 23.5 10.9 22.2 10.9 C21.6 10.9 21 11.1 20.6 11.5 C20.4 10.4 19.4 9.6 18.2 9.6 C17.5 9.6 16.9 9.9 16.5 10.4 C16.2 9.4 15.3 8.7 14.2 8.7 C13.5 8.7 12.8 9 12.4 9.5 V5 C12.4 3.6 11.3 2.5 9.9 2.5 H8.5 Z"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth={1.7}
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
  handSvgWrap: {
    position: 'absolute',
    // Aligns SVG index fingertip (9, 2.5) to (CENTER, CENTER)
    left: CENTER - 9,
    top: CENTER - 2.5,
  },
  highlight: {
    position: 'absolute',
    borderWidth: 2,
  },
});
