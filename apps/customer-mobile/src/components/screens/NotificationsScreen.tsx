import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { StatusBar } from 'expo-status-bar';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useNotifications } from '../../context/NotificationsContext';
import { AppHeader } from '../layout/AppHeader';
import { CARD_SHADOW } from '../common/cardStyles';
import { TabEmptyStateCard } from '../common/TabEmptyStateCard';
import { SCREEN_TITLES } from '../../constants/terminology';

export const NotificationsScreen: React.FC = () => {
  const { navigateTo } = useNavigationUi();
  const { notifications, openNotification, markAllNotificationsAsRead } = useNotifications();
  const isEmpty = notifications.length === 0;
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <View className="flex-1 bg-[#2563eb]">
      <StatusBar style="light" />

      {/* Top Header */}
      <AppHeader
        title={SCREEN_TITLES.alerts}
        subtitle={SCREEN_TITLES.alertsSubtitle}
        subtitleUppercase={false}
      />

      {/* Main Sheet with Curved Transition */}
      <View
        className={`flex-1 rounded-t-[32px] pt-4 overflow-hidden relative ${
          isEmpty ? 'bg-[#f6f8fc]' : 'bg-[#f8fafc]'
        }`}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 112 }}
        >
          {isEmpty ? (
            <TabEmptyStateCard
              icon={
                <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
                    stroke="#2563eb"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <Path
                    d="M13.73 21a2 2 0 0 1-3.46 0"
                    stroke="#2563eb"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              }
              title="No alerts yet"
              description="When your order status updates or your parcel is ready to claim, you’ll see alerts here."
              actionLabel="View Orders"
              onAction={() => navigateTo('transactions')}
            />
          ) : (
            <View
              className="rounded-[24px] bg-white border border-[#f1f5f9] mb-4 overflow-hidden"
              style={CARD_SHADOW}
            >
              {/* Card Header */}
              <View className="flex-row items-center justify-between px-5 pt-4 pb-3.5 border-b border-[#f1f5f9]">
                <Text className="text-[11px] font-bold tracking-wider text-[#64748b] uppercase">
                  INBOX
                </Text>

                <View className="flex-row items-center gap-2">
                  {unreadCount > 0 ? (
                    <>
                      <View className="flex-row items-center px-2.5 py-1 rounded-full bg-[#eff6ff] border border-[#dbeafe]">
                        <View className="w-1.5 h-1.5 rounded-full bg-[#2563eb] mr-1.5" />
                        <Text className="text-[11px] font-bold text-[#2563eb]">
                          {unreadCount} unread
                        </Text>
                      </View>

                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={markAllNotificationsAsRead}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 active:bg-slate-200"
                      >
                        <Text className="text-[11px] font-semibold text-[#2563eb]">
                          Mark all as read
                        </Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <View className="flex-row items-center px-2.5 py-1 rounded-full bg-[#eff6ff] border border-[#dbeafe]">
                      <View className="w-1.5 h-1.5 rounded-full bg-[#2563eb] mr-1.5" />
                      <Text className="text-[11px] font-bold text-[#2563eb]">
                        All caught up
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {notifications.map((item, idx) => {
                const isLast = idx === notifications.length - 1;
                return (
                  <TouchableOpacity
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityHint={item.orderId?.trim() ? 'Opens order details' : undefined}
                    activeOpacity={0.7}
                    onPress={() => openNotification(item)}
                    className={`px-5 py-4 ${!isLast ? 'border-b border-[#f1f5f9]' : ''} ${
                      item.unread ? 'bg-[#f8faff]' : 'bg-white'
                    }`}
                  >
                    <View className="flex-row items-start justify-between">
                      <View className="flex-1 pr-3">
                        <View className="flex-row items-center">
                          {item.unread && (
                            <View className="w-2 h-2 rounded-full bg-[#2563eb] mr-2" />
                          )}
                          <Text
                            className={`text-[13px] font-bold ${
                              item.unread ? 'text-[#1e293b]' : 'text-slate-700'
                            }`}
                          >
                            {item.title}
                          </Text>
                        </View>
                        <Text className="text-[12px] font-normal text-[#64748b] mt-1 leading-[18px]">
                          {item.body}
                        </Text>
                      </View>
                      <Text className="text-[11px] font-medium text-[#94a3b8] shrink-0 mt-0.5">
                        {item.time}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ScrollView>

      </View>
    </View>
  );
};

export default NotificationsScreen;
