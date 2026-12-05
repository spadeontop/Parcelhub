import React from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { CARD_SHADOW } from '../common/cardStyles';
import { HUB_INFO } from '../../constants/terminology';

interface OrderHubCardProps {
  readonly hubName?: string;
  readonly hubAddress?: string;
  readonly hubOpen?: boolean;
  readonly statusOverride?: 'refunded';
  readonly style?: StyleProp<ViewStyle>;
}

/**
 * Shared hub location card displaying the pickup hub name, address,
 * and understated open/closed or refunded status pill.
 */
export const OrderHubCard: React.FC<OrderHubCardProps> = ({
  hubName = HUB_INFO.name,
  hubAddress = HUB_INFO.address,
  hubOpen = true,
  statusOverride,
  style,
}) => {
  const pillLabel =
    statusOverride === 'refunded' ? 'Refunded' : hubOpen ? 'Open' : 'Closed';

  const pillBackground =
    statusOverride === 'refunded'
      ? '#f1f5f9'
      : hubOpen
      ? '#f0fdf4'
      : '#fef2f2';

  const pillTextColor =
    statusOverride === 'refunded'
      ? '#475569'
      : hubOpen
      ? '#15803d'
      : '#dc2626';

  return (
    <View
      className="bg-white border border-[#edf2f7] rounded-[20px] px-5 py-4 mb-3.5 flex-row items-center justify-between"
      style={[CARD_SHADOW, style]}
    >
      <View className="flex-1 pr-3">
        <Text
          className="text-[14.5px] font-bold text-[#0f172a] tracking-[-0.2px]"
          numberOfLines={1}
        >
          {hubName}
        </Text>
        <Text
          className="text-[12px] text-[#64748b] font-normal mt-0.5"
          numberOfLines={1}
        >
          {hubAddress}
        </Text>
      </View>

      <View
        className="px-3 py-1 rounded-full items-center justify-center"
        style={{ backgroundColor: pillBackground }}
      >
        <Text
          className="text-[12px] font-semibold"
          style={{ color: pillTextColor }}
        >
          {pillLabel}
        </Text>
      </View>
    </View>
  );
};

export default OrderHubCard;
