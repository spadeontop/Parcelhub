import React, { ReactNode, useEffect } from 'react';
import { View, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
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

function AnimatedRailLine({ color }: { color: string }) {
  const isFilled = color !== INACTIVE_LINE;
  const fillProgress = useSharedValue(isFilled ? 1 : 0);

  useEffect(() => {
    fillProgress.value = withTiming(isFilled ? 1 : 0, {
      duration: 280,
      easing: MOTION_EASING.gcash,
    });
  }, [isFilled, fillProgress]);

  const fillStyle = useAnimatedStyle(() => ({
    height: `${fillProgress.value * 100}%`,
  }));

  return (
    <View className="flex-1 w-[2px] overflow-hidden" style={{ backgroundColor: INACTIVE_LINE }}>
      <Animated.View
        style={[
          { width: '100%', backgroundColor: isFilled ? color : BRAND_BLUE },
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
          <AnimatedRailLine color={topLineColor} />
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
          <AnimatedRailLine color={bottomLineColor} />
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
