import type { ReactNode } from 'react';
import { Platform, Text, TouchableOpacity, View, type ViewStyle } from 'react-native';
import { CARD_SHADOW } from './cardStyles';

const emptyCardShadow: ViewStyle =
  Platform.OS === 'android' && Platform.Version >= 28
    ? { boxShadow: '0px 4px 16px rgba(26, 46, 84, 0.05)' }
    : { ...CARD_SHADOW, shadowColor: '#1a2e54', shadowRadius: 16 };

interface TabEmptyStateCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  actionOpacity?: number;
}

export function TabEmptyStateCard({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionOpacity = 1,
}: TabEmptyStateCardProps) {
  return (
    <View
      className="h-[352px] w-full items-center justify-center gap-6 rounded-[24px] bg-white px-7 py-4"
      style={emptyCardShadow}
    >
      <View className="h-[76px] w-[76px] items-center justify-center rounded-full bg-[#eff6ff]">
        <View className="h-[54px] w-[54px] items-center justify-center rounded-full bg-[#dbeafe]/60">
          {icon}
        </View>
      </View>
      <View className="w-full gap-2">
        <Text className="text-center text-base font-semibold leading-6 text-[#17233b]">
          {title}
        </Text>
        <Text className="text-center text-[13px] font-normal leading-5 text-[#64748b]">
          {description}
        </Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        activeOpacity={0.8}
        onPress={onAction}
        className="min-h-[44px] min-w-[132px] items-center justify-center rounded-xl bg-[#2563eb] px-4 py-2"
        style={{ opacity: actionOpacity }}
      >
        <Text className="text-center text-xs font-semibold leading-[18px] text-white">
          {actionLabel}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
