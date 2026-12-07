import React from 'react';
import { ScrollView, View } from 'react-native';
import { CARD_SHADOW } from '../common/cardStyles';
import { ShimmerBox, SkeletonGroup } from '../common/Skeleton';

interface TimedQrPassSkeletonProps {
  readonly accessibilityLabel?: string;
}

export const TimedQrPassSkeleton: React.FC<TimedQrPassSkeletonProps> = ({
  accessibilityLabel = 'Preparing QR pass',
}) => (
  <SkeletonGroup enabled>
    <ScrollView
      className="flex-1 px-4"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: true }}
    >
      {/* Main QR Pass Card */}
      <View
        className="w-full rounded-[20px] bg-white border border-[#edf2f7] p-5 items-center mb-3.5"
        style={CARD_SHADOW}
      >
        {/* Centered Ticket Header */}
        <View className="w-full pb-4 border-b border-[#f1f5f9] items-center">
          <ShimmerBox className="w-20 h-3 rounded-full" />
          <ShimmerBox className="w-28 h-5 rounded-md mt-2" />
        </View>

        {/* Square QR Frame Placeholder */}
        <View className="my-5 p-4 rounded-[18px] bg-[#f8fafc] border border-[#f1f5f9]">
          <ShimmerBox className="w-[184px] h-[184px] rounded-[12px]" />
        </View>

        {/* Timer / Status Strip Placeholder */}
        <View className="w-full bg-[#f8fafc] border border-[#f1f5f9] rounded-[14px] py-3.5 px-4 items-center">
          <ShimmerBox className="w-24 h-3 rounded-full" />
          <ShimmerBox className="w-20 h-6 rounded-md mt-2" />
        </View>

        {/* Instruction Lines */}
        <ShimmerBox className="w-56 h-3 rounded-full mt-3.5" />
        <ShimmerBox className="w-40 h-3 rounded-full mt-1.5" />
      </View>

      {/* Details Card Placeholder */}
      <View
        className="bg-white border border-[#edf2f7] rounded-[20px] p-5 mb-4"
        style={CARD_SHADOW}
      >
        <ShimmerBox className="w-28 h-3 rounded-full" />
        <View className="mt-3 pb-4 border-b border-[#f1f5f9] gap-2">
          <ShimmerBox className="w-4/5 h-4 rounded-md" />
        </View>
        <View className="pt-3.5 flex-row items-center justify-between">
          <ShimmerBox className="w-24 h-3.5 rounded-full" />
          <ShimmerBox className="w-20 h-5 rounded-md" />
        </View>
      </View>

      {/* Bottom Back Link Placeholder */}
      <View className="items-center pt-1">
        <ShimmerBox className="w-16 h-3.5 rounded-full my-2" />
      </View>
    </ScrollView>
  </SkeletonGroup>
);

export default TimedQrPassSkeleton;
