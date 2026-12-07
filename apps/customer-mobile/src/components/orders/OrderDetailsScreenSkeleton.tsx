import React from 'react';
import { ScrollView, View } from 'react-native';
import { CARD_SHADOW } from '../common/cardStyles';
import { ShimmerBox, SkeletonGroup } from '../common/Skeleton';

const TIMELINE_STEP_PRESETS = [
  { titleWidth: 108, descWidth: '84%' as const, hasTimestamp: true },
  { titleWidth: 118, descWidth: '76%' as const, hasTimestamp: true },
  { titleWidth: 102, descWidth: '88%' as const, hasTimestamp: false },
  { titleWidth: 96, descWidth: '72%' as const, hasTimestamp: false },
] as const;

export const OrderDetailsScreenSkeleton: React.FC = () => (
  <SkeletonGroup enabled>
    <ScrollView
      className="flex-1 px-4"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 40 }}
      accessibilityLabel="Loading order details"
      accessibilityState={{ busy: true }}
    >
      {/* Section 1: Order Details Card */}
      <View
        className="bg-white border border-[#edf2f7] rounded-[20px] p-5 mb-3.5"
        style={CARD_SHADOW}
      >
        <ShimmerBox className="w-28 h-3 rounded-full" />

        {/* Product Title Block */}
        <View className="mt-3 pb-4 border-b border-[#f1f5f9] gap-2">
          <ShimmerBox className="w-11/12 h-4 rounded-md" />
          <ShimmerBox className="w-3/5 h-4 rounded-md" />
        </View>

        {/* Recipient & Tracking Rows */}
        <View className="pt-3.5 gap-3.5">
          <View className="flex-row items-center justify-between">
            <ShimmerBox className="w-24 h-3.5 rounded-full" />
            <ShimmerBox className="w-32 h-3.5 rounded-full" />
          </View>
          <View className="flex-row items-center justify-between">
            <ShimmerBox className="w-28 h-3.5 rounded-full" />
            <ShimmerBox className="w-36 h-7 rounded-[8px]" />
          </View>
        </View>

        {/* Amount Summary Row */}
        <View className="mt-4 pt-3 border-t border-[#f1f5f9] flex-row items-center justify-between">
          <ShimmerBox className="w-24 h-3.5 rounded-full" />
          <ShimmerBox className="w-20 h-5 rounded-md" />
        </View>
      </View>

      {/* Section 2: Hub Location Card */}
      <View
        className="bg-white border border-[#edf2f7] rounded-[20px] px-5 py-4 mb-3.5 flex-row items-center justify-between"
        style={CARD_SHADOW}
      >
        <View className="flex-1 pr-3">
          <ShimmerBox className="w-36 h-4 rounded-md" />
          <ShimmerBox className="w-44 h-3 rounded-full mt-2" />
        </View>
        <ShimmerBox className="w-14 h-6 rounded-full shrink-0" />
      </View>

      {/* Section 3: Order Timeline Card */}
      <View
        className="bg-white border border-[#edf2f7] rounded-[20px] p-5 mb-4"
        style={CARD_SHADOW}
      >
        <View className="flex-row items-center justify-between mb-4">
          <ShimmerBox className="w-28 h-3 rounded-full" />
          <ShimmerBox className="w-8 h-8 rounded-[10px]" />
        </View>

        {TIMELINE_STEP_PRESETS.map((step, idx) => {
          const isLast = idx === TIMELINE_STEP_PRESETS.length - 1;
          return (
            <View key={idx} className="flex-row">
              {/* Step Node + Connector */}
              <View className="items-center mr-3" style={{ width: 20 }}>
                <ShimmerBox className="w-5 h-5 rounded-full" />
                {!isLast && (
                  <View className="w-[2px] flex-1 bg-[#e2e8f0] my-1 min-h-[26px]" />
                )}
              </View>

              {/* Step Content */}
              <View className={`flex-1 ${isLast ? 'pb-0' : 'pb-4'}`}>
                <View className="flex-row items-center justify-between">
                  <ShimmerBox
                    className="h-3.5 rounded-md"
                    style={{ width: step.titleWidth }}
                  />
                  {step.hasTimestamp && (
                    <ShimmerBox className="w-14 h-3 rounded-full" />
                  )}
                </View>
                <ShimmerBox
                  className="h-3 rounded-full mt-2"
                  style={{ width: step.descWidth }}
                />
              </View>
            </View>
          );
        })}
      </View>

      {/* Section 4: Primary Action & Secondary Link Placeholders */}
      <View className="pt-2 gap-4 items-center">
        <ShimmerBox className="w-full h-[48px] rounded-[12px]" />
        <ShimmerBox className="w-28 h-3.5 rounded-full my-2" />
      </View>
    </ScrollView>
  </SkeletonGroup>
);

export default OrderDetailsScreenSkeleton;
