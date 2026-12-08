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
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly imgWidth: number;
  readonly imgHeight: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly ptrX: SharedValue<number>;
  readonly ptrY: SharedValue<number>;
  readonly ptrOpacity: SharedValue<number>;
  readonly ptrPressScale: SharedValue<number>;
  readonly rippleProgress: SharedValue<number>;
  readonly cameraTx: SharedValue<number>;
  readonly cameraTy: SharedValue<number>;
  readonly cameraScale: SharedValue<number>;
  readonly accentColor: string;
}

// Closed silhouette matching Lucide's 24x24 `Pointer` icon (index tip at 8, 2)
const HAND_SILHOUETTE =
  'M6 14 V4 A2 2 0 0 1 10 4 V9 A2 2 0 0 1 14 9 V10 A2 2 0 0 1 18 10 V11 A2 2 0 1 1 22 11 V14 A8 8 0 0 1 14 22 H12 C9.2 22 7.5 21.14 6.01 19.66 L2.41 16.06 A2 2 0 0 1 5.24 13.24 L6 14 Z';

/**
 * Renders the pointing hand cursor and tap ripple in unscaled frame space,
 * projecting image-space coordinates through the active camera transform so
 * the SVG stays crisp, enlarged, and unstretched at every zoom level.
 */
export const GuidePointerOverlay: React.FC<GuidePointerOverlayProps> = ({
  frameWidth,
  frameHeight,
  imgWidth,
  imgHeight,
  offsetX,
  offsetY,
  ptrX,
  ptrY,
  ptrOpacity,
  ptrPressScale,
  rippleProgress,
  cameraTx,
  cameraTy,
  cameraScale,
  accentColor,
}) => {
  const pointerContainerStyle = useAnimatedStyle(() => {
    const px = offsetX + ptrX.value * imgWidth;
    const py = offsetY + ptrY.value * imgHeight;
    const screenX =
      frameWidth / 2 + cameraTx.value + cameraScale.value * (px - frameWidth / 2);
    const screenY =
      frameHeight / 2 + cameraTy.value + cameraScale.value * (py - frameHeight / 2);

    return {
      opacity: ptrOpacity.value,
      transform: [
        { translateX: screenX },
        { translateY: screenY },
        { scale: ptrPressScale.value },
      ],
    };
  });

  const rippleStyle = useAnimatedStyle(() => {
    const p = rippleProgress.value;
    const active = p > 0 && p < 1;
    return {
      opacity: active ? (1 - p) * 0.75 : 0,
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
          { borderColor: accentColor, backgroundColor: `${accentColor}1f` },
          rippleStyle,
        ]}
      />
      <View style={styles.handSvgWrap}>
        <Svg width={36} height={36} viewBox="0 0 24 24">
          {/* Soft drop shadow for subtle lift off white UI */}
          <Path
            d={HAND_SILHOUETTE}
            fill="rgba(15, 23, 42, 0.2)"
            transform="translate(1, 1.5)"
          />
          {/* Subtle off-white fill + crisp dark finger strokes */}
          <Path d={HAND_SILHOUETTE} fill="#f8fafc" />
          <Path
            d="M10 9.5 V4 a2 2 0 0 0 -4 0 v10"
            fill="none"
            stroke="#0f172a"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M14 10 V9 a2 2 0 0 0 -4 0 v1"
            fill="none"
            stroke="#0f172a"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M18 11 v-1 a2 2 0 0 0 -4 0"
            fill="none"
            stroke="#0f172a"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M18 11 a2 2 0 1 1 4 0 v3 a8 8 0 0 1 -8 8 h-2 c-2.8 0 -4.5 -.86 -5.99 -2.34 l-3.6 -3.6 a2 2 0 0 1 2.83 -2.82 L7 15"
            fill="none"
            stroke="#0f172a"
            strokeWidth={1.7}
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

const BOX_SIZE = 84;
const CENTER = BOX_SIZE / 2;
// SVG is 36x36 with 24x24 viewBox -> 1.5x scale; index fingertip (8, 2) maps to (12, 3)
const TIP_X = 12;
const TIP_Y = 3;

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
    left: CENTER - TIP_X,
    top: CENTER - TIP_Y,
    width: 36,
    height: 36,
  },
  highlight: {
    position: 'absolute',
    borderWidth: 2,
  },
});
