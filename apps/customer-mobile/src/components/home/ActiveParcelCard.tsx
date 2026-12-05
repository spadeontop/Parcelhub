import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import {
  getOrderProgressStep,
  getStatusCtaLabel,
  getStatusLabel,
} from '../../utils/statusHelpers';
import {
  ACTION_LABELS,
  ORDER_FALLBACKS,
  PREPAID_PROGRESS_STAGES,
  PROGRESS_STAGES,
} from '../../constants/terminology';
import { CustomerOrderSummary } from '../../types/api';
import { ActiveParcelCardShell } from './ActiveParcelCardShell';
import { ActiveParcelCardSkeleton } from './HomeScreenSkeleton';

export const ParcelGraphic: React.FC<{
  size?: number;
  showReadyBadge?: boolean;
}> = ({ size = 88, showReadyBadge = false }) => (
  <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <Polygon points="32,8 53,20 32,32 11,20" fill="#ffffff" />
    <Polygon points="11,20 32,32 32,56 11,44" fill="#dbeafe" />
    <Polygon points="32,32 53,20 53,44 32,56" fill="#93c5fd" />
    <Polygon points="39,12 46,16 25,28 18,24" fill="#60a5fa" />
    <Polygon points="18,24 25,28 25,38 18,34" fill="#3b82f6" />
    <Polygon points="41,41 48,37 48,43 41,47" fill="#ffffff" />
    {showReadyBadge && (
      <>
        <Circle
          cx="48"
          cy="48"
          r="10"
          fill="#10b981"
          stroke="#1d4ed8"
          strokeWidth="2.5"
        />
        <Path
          d="M44 48.2l2.6 2.6 5.4-5.6"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    )}
  </Svg>
);

export const TransitVanGraphic: React.FC<{ size?: number }> = ({
  size = 88,
}) => (
  <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <Path
      d="M5 24h7M3 31h6M6 38h5"
      stroke="#93c5fd"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <Rect x="13" y="18" width="27" height="24" rx="4" fill="#ffffff" />
    <Rect x="17" y="24" width="14" height="3.5" rx="1.75" fill="#93c5fd" />
    <Rect x="17" y="30" width="9" height="3" rx="1.5" fill="#dbeafe" />
    <Path
      d="M40 24h10.5c1.5 0 2.9.8 3.6 2.1l4.2 7.4c.5.9.7 1.8.7 2.8V42a2 2 0 01-2 2H40V24z"
      fill="#dbeafe"
    />
    <Path
      d="M43 27h6.2c.8 0 1.6.4 2 1.2l2.6 4.8H43V27z"
      fill="#2563eb"
    />
    <Rect x="13" y="40" width="46" height="4" rx="2" fill="#93c5fd" />
    <Circle
      cx="23"
      cy="45"
      r="5.5"
      fill="#1e3a8a"
      stroke="#ffffff"
      strokeWidth="2.2"
    />
    <Circle
      cx="49"
      cy="45"
      r="5.5"
      fill="#1e3a8a"
      stroke="#ffffff"
      strokeWidth="2.2"
    />
  </Svg>
);

interface ActiveParcelCardProps {
  order: CustomerOrderSummary | null;
  isLoading?: boolean;
  isBlacklisted?: boolean;
  onPressOrder: (order: CustomerOrderSummary) => void;
  onCreateOrder: () => void;
}

export const ActiveParcelCard: React.FC<ActiveParcelCardProps> = ({
  order,
  isLoading = false,
  isBlacklisted = false,
  onPressOrder,
  onCreateOrder,
}) => {
  if (isLoading && !order) {
    return <ActiveParcelCardSkeleton />;
  }

  const isReady = order?.status === 'READY_TO_CLAIM';
  const isPrepaid = order?.price === 0;
  const progressStages = isPrepaid ? PREPAID_PROGRESS_STAGES : PROGRESS_STAGES;

  const ctaLabel = !order
    ? ACTION_LABELS.newOrderPlus
    : getStatusCtaLabel(order.status, {
        isClaimActive: order.isClaimActive,
        isPrepaid,
      });

  return (
    <ActiveParcelCardShell>
      {order ? (
          <>
            <View className="flex-row items-center mb-4">
              <View className="-ml-3 mr-2.5 shrink-0">
                {order.status === 'AWAITING_PARCEL' ? (
                  <TransitVanGraphic size={88} />
                ) : (
                  <ParcelGraphic size={88} showReadyBadge={isReady} />
                )}
              </View>

              <View className="flex-1">
                <Text className="text-[11px] font-bold text-[#dbeafe] uppercase tracking-[0.8px] mb-1">
                  {getStatusLabel(order.status, {
                    isClaimActive: order.isClaimActive,
                    isPrepaid,
                  })}
                </Text>

                <Text
                  className="text-[20px] font-bold text-white tracking-tight leading-[26px]"
                  numberOfLines={2}
                  ellipsizeMode="tail"
                >
                  {order.productName || ORDER_FALLBACKS.untitledOrder}
                </Text>
              </View>
            </View>

            {/* Labeled 3-Stage Progress */}
            <View className="mb-4">
              <View className="flex-row gap-1.5 mb-1.5">
                {progressStages.map((stage, index) => {
                  const step = index + 1;
                  const activeStep = getOrderProgressStep(order.status);
                  const isFilled = step <= activeStep;
                  return (
                    <View
                      key={stage}
                      className="flex-1 h-1.5 rounded-full"
                      style={{
                        backgroundColor: isFilled
                          ? '#ffffff'
                          : 'rgba(255, 255, 255, 0.24)',
                      }}
                    />
                  );
                })}
              </View>
              <View className="flex-row justify-between">
                {progressStages.map((stage, index) => {
                  const step = index + 1;
                  const activeStep = getOrderProgressStep(order.status);
                  const isCurrent = step === activeStep;
                  return (
                    <Text
                      key={stage}
                      numberOfLines={1}
                      className="flex-1 text-[10.5px]"
                      style={{
                        textAlign:
                          index === 0 ? 'left' : index === 1 ? 'center' : 'right',
                        color: isCurrent
                          ? '#ffffff'
                          : 'rgba(219, 234, 254, 0.72)',
                        fontWeight: isCurrent ? '600' : '400',
                      }}
                    >
                      {stage}
                    </Text>
                  );
                })}
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => onPressOrder(order)}
              className="w-full h-11 rounded-xl bg-white items-center justify-center"
            >
              <Text className="text-[13px] font-bold text-[#2563eb]">
                {ctaLabel}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <View className="flex-row items-center mb-4">
              <View className="-ml-3 mr-2 shrink-0">
                <ParcelGraphic size={88} />
              </View>

              <View className="flex-1">
                <Text className="text-[11px] font-bold text-[#dbeafe] uppercase tracking-[0.8px] mb-1">
                  PARCELHUB PICKUP
                </Text>
                <Text className="text-[20px] font-bold text-white tracking-tight">
                  Expecting a delivery?
                </Text>
                <Text className="text-[13px] text-[#dbeafe] mt-1 leading-[19px]">
                  Create an order to track your parcel at the hub.
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onCreateOrder}
              className="w-full h-11 rounded-xl bg-white items-center justify-center"
              style={{ opacity: isBlacklisted ? 0.5 : 1 }}
            >
              <Text className="text-[13px] font-bold text-[#2563eb]">
                {ctaLabel}
              </Text>
            </TouchableOpacity>
          </>
        )}
    </ActiveParcelCardShell>
  );
};

export default ActiveParcelCard;
