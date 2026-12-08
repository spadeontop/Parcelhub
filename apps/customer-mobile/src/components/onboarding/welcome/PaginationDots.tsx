import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const DOT_SIZE = 8;
const DOT_RADIUS = DOT_SIZE / 2;
const DOT_ACTIVE_WIDTH = 24;
const DOT_GAP = 8;
const DOT_STEP = DOT_SIZE + DOT_GAP;
const DOT_EXTRA = DOT_ACTIVE_WIDTH - DOT_SIZE;

function PaginationTrackDot({
  index,
  scrollX,
  pageWidth,
  brandFirstSlide,
  onPress,
}: {
  index: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
  brandFirstSlide: boolean;
  onPress: () => void;
}) {
  const dotStyle = useAnimatedStyle(() => {
    const safeWidth = pageWidth > 0 ? pageWidth : 1;
    const page = scrollX.value / safeWidth;
    const shiftProgress = Math.max(0, Math.min(1, (page - (index - 0.5)) / 0.5));
    const translateX = index * DOT_STEP + (1 - shiftProgress) * DOT_EXTRA;

    const dist = Math.abs(page - index);
    const opacity = dist < 0.45 ? 0 : Math.min(1, (dist - 0.45) / 0.25);

    return {
      opacity,
      transform: [{ translateX }],
      backgroundColor: brandFirstSlide
        ? interpolateColor(
            scrollX.value,
            [0, safeWidth],
            ['rgba(255, 255, 255, 0.35)', '#CBD5E1']
          )
        : '#CBD5E1',
    };
  });

  return (
    <Animated.View style={[styles.trackDotWrap, dotStyle]}>
      <Pressable onPress={onPress} hitSlop={8} style={styles.trackDotHit} />
    </Animated.View>
  );
}

export function PaginationDots({
  count,
  scrollX,
  pageWidth,
  brandFirstSlide = false,
  onPressDot,
}: {
  count: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
  brandFirstSlide?: boolean;
  onPressDot: (index: number) => void;
}) {
  const totalWidth = DOT_ACTIVE_WIDTH + Math.max(0, count - 1) * DOT_STEP;

  const wormProps = useAnimatedProps(() => {
    const safeWidth = pageWidth > 0 ? pageWidth : 1;
    const maxPage = Math.max(0, count - 1);
    const rawPage = scrollX.value / safeWidth;
    const page = Math.max(0, Math.min(maxPage, rawPage));
    const idx = Math.floor(page);
    const frac = page - idx;

    const headRaw = Math.min(1, frac / 0.6);
    const headT = 1 - (1 - headRaw) * (1 - headRaw);

    const tailRaw = Math.max(0, (frac - 0.35) / 0.65);
    const tailT = tailRaw * tailRaw * (3 - 2 * tailRaw);

    const left = (idx + tailT) * DOT_STEP;
    const right = (idx + headT) * DOT_STEP + DOT_ACTIVE_WIDTH;

    const stretchBell = 4 * frac * (1 - frac);
    const pinch = 3.2 * stretchBell;
    const lx = left + DOT_RADIUS;
    const rx = right - DOT_RADIUS;
    const mx = (lx + rx) / 2;

    const d = `M ${lx} 0 Q ${mx} ${pinch} ${rx} 0 A ${DOT_RADIUS} ${DOT_RADIUS} 0 0 1 ${rx} ${DOT_SIZE} Q ${mx} ${DOT_SIZE - pinch} ${lx} ${DOT_SIZE} A ${DOT_RADIUS} ${DOT_RADIUS} 0 0 1 ${lx} 0 Z`;

    return {
      d,
      fill: brandFirstSlide
        ? interpolateColor(scrollX.value, [0, safeWidth], ['#FFFFFF', '#215cd4'])
        : '#215cd4',
    };
  });

  return (
    <View style={[styles.dotsRow, { width: totalWidth, height: DOT_SIZE }]}>
      {Array.from({ length: count }).map((_, idx) => (
        <PaginationTrackDot
          key={idx}
          index={idx}
          scrollX={scrollX}
          pageWidth={pageWidth}
          brandFirstSlide={brandFirstSlide}
          onPress={() => onPressDot(idx)}
        />
      ))}
      <Svg
        pointerEvents="none"
        width={totalWidth}
        height={DOT_SIZE}
        style={styles.dotDropletSvg}
      >
        <AnimatedPath animatedProps={wormProps} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  dotsRow: {
    position: 'relative',
  },
  trackDotWrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  trackDotHit: {
    width: DOT_SIZE,
    height: DOT_SIZE,
  },
  dotDropletSvg: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
