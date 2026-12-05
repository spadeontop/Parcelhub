import React, { ReactNode, useEffect } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { MOTION_EASING, MOTION_SPRING } from '../common/motion';

const BRAND_BLUE = '#215cd4';
const INACTIVE_LINE = '#e2e8f0';

export interface CreateOrderStepRowProps {
  readonly stepNumber: number;
  readonly isDone?: boolean;
  readonly isActive?: boolean;
  readonly isError?: boolean;
  readonly topLineColor?: string | null;
  readonly bottomLineColor?: string | null;
  readonly contentPaddingBottom?: number;
  readonly children: ReactNode;
}

function AnimatedRailLine({
  color,
  position,
}: {
  color: string;
  position: 'top' | 'bottom';
}) {
  const isFilled = color !== INACTIVE_LINE;
  const [railHeight, setRailHeight] = React.useState(0);
  const fillProgress = useSharedValue(isFilled ? 1 : 0);

  useEffect(() => {
    const duration = 160;
    const delay = isFilled
      ? position === 'top'
        ? 150
        : 0
      : position === 'bottom'
        ? 150
        : 0;

    fillProgress.value = withDelay(
      delay,
      withTiming(isFilled ? 1 : 0, {
        duration,
        easing: position === 'bottom' ? MOTION_EASING.linear : MOTION_EASING.easeOut,
      })
    );
  }, [isFilled, position, fillProgress]);

  const fillStyle = useAnimatedStyle(() => ({
    height: railHeight > 0 ? fillProgress.value * railHeight : isFilled ? '100%' : 0,
  }), [railHeight, isFilled]);

  return (
    <View
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height;
        if (h > 0 && h !== railHeight) setRailHeight(h);
      }}
      className="flex-1 w-[2px] overflow-hidden"
      style={{ backgroundColor: INACTIVE_LINE }}
    >
      <Animated.View
        style={[
          { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: isFilled ? color : BRAND_BLUE },
          fillStyle,
        ]}
      />
    </View>
  );
}

/**
 * Vertically-centered left-rail step indicator ((1) -> (2)) aligned beside a step card.
 */
export const CreateOrderStepRow: React.FC<CreateOrderStepRowProps> = ({
  stepNumber,
  isDone = false,
  isActive = false,
  isError = false,
  topLineColor = null,
  bottomLineColor = null,
  contentPaddingBottom = 0,
  children,
}) => {
  const badgeScale = useSharedValue(1);

  useEffect(() => {
    if (isDone || isActive) {
      badgeScale.value = 0.82;
      badgeScale.value = withSpring(1, MOTION_SPRING.pop);
    }
  }, [isDone, isActive, badgeScale]);

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  return (
    <View className="flex-row items-stretch">
      {/* Left Vertical Rail */}
      <View className="w-5 items-center mr-2.5">
        {topLineColor ? (
          <AnimatedRailLine color={topLineColor} position="top" />
        ) : (
          <View className="flex-1" />
        )}

        <Animated.View style={badgeAnimatedStyle}>
          {isDone ? (
            <View
              className="w-5 h-5 rounded-full bg-[#215cd4] items-center justify-center"
              style={{
                shadowColor: BRAND_BLUE,
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.2,
                shadowRadius: 3,
                elevation: 2,
              }}
            >
              <Svg width={11} height={11} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M20 6L9 17L4 12"
                  stroke="#ffffff"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          ) : isActive ? (
            <View
              className="w-5 h-5 rounded-full items-center justify-center"
              style={{
                backgroundColor: isError ? '#dc2626' : BRAND_BLUE,
                shadowColor: isError ? '#dc2626' : BRAND_BLUE,
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.22,
                shadowRadius: 3,
                elevation: 2,
              }}
            >
              <Text className="text-[10px] font-bold text-white">
                {stepNumber}
              </Text>
            </View>
          ) : (
            <View
              className="w-5 h-5 rounded-full items-center justify-center border-[1.5px]"
              style={{
                backgroundColor: isError ? '#fef2f2' : '#f1f5f9',
                borderColor: isError ? '#f87171' : '#cbd5e1',
              }}
            >
              <Text
                className="text-[10px] font-bold"
                style={{ color: isError ? '#dc2626' : '#94a3b8' }}
              >
                {stepNumber}
              </Text>
            </View>
          )}
        </Animated.View>

        {bottomLineColor ? (
          <AnimatedRailLine color={bottomLineColor} position="bottom" />
        ) : (
          <View className="flex-1" />
        )}
      </View>

      {/* Right Step Card Slot */}
      <View className="flex-1" style={{ paddingBottom: contentPaddingBottom }}>
        {children}
      </View>
    </View>
  );
};

export default CreateOrderStepRow;
