import type { ReactNode } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { CARD_SHADOW } from './cardStyles';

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
      className="min-h-[352px] items-center justify-center gap-6 rounded-[24px] bg-white px-7 py-10"
      style={{ ...CARD_SHADOW, shadowColor: '#1a2e54', shadowRadius: 16 }}
    >
      <View className="h-16 w-16 items-center justify-center rounded-full bg-[#eff5ff]">
        {icon}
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
