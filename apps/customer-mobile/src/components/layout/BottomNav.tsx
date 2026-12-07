import React, { ComponentRef, useEffect, useMemo, useRef } from 'react';
import { Platform, View, Text, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useNotifications } from '../../context/NotificationsContext';
import { useAuthSession } from '../../context/AuthSessionContext';
import { useSpotlight } from '../../context/SpotlightContext';
import { AnimatedPressable } from '../common/AnimatedPressable';
import { useAddOrder } from '../../hooks/useAddOrder';
import { ACTION_LABELS, NAV_LABELS } from '../../constants/terminology';

const tabStyle: ViewStyle = {
  alignItems: 'center',
  justifyContent: 'center',
  alignSelf: 'stretch',
  height: 48,
  gap: 3,
};

const supportsBoxShadow = Platform.OS !== 'android' || Platform.Version >= 28;

interface BottomNavProps {
  activeTab?: 'home' | 'transactions' | 'notifications' | 'profile';
}

const BottomNavBase: React.FC<BottomNavProps> = ({ activeTab = 'home' }) => {
  const { navigateTo } = useNavigationUi();
  const { openAddOrder, isBlacklisted } = useAddOrder();
  const { notifications } = useNotifications();
  const { customer } = useAuthSession();
  const { registerTarget } = useSpotlight();
  const addOrderFabRef = useRef<ComponentRef<typeof View>>(null);
  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    return registerTarget('bottom-nav-add-order', addOrderFabRef);
  }, [registerTarget]);

  const userInitials = useMemo(() => {
    const first = customer?.firstName?.trim() || '';
    const last = customer?.lastName?.trim() || '';
    if (first && last) return `${first[0]}${last[0]}`.toUpperCase();
    if (first) return first.slice(0, 2).toUpperCase();
    return 'U';
  }, [customer?.firstName, customer?.lastName]);

  return (
    <View
      pointerEvents="box-none"
      className="absolute bottom-4 left-4 right-4 h-[83px] flex-row items-end px-2.5 pb-2.5"
      style={{ zIndex: 50, elevation: 10 }}
    >
      <View
        pointerEvents="none"
        className="absolute bottom-0 left-0 right-0 h-[68px] rounded-full bg-white"
        style={supportsBoxShadow ? { boxShadow: '0px 8px 12px rgba(15, 23, 42, 0.08)' } : { elevation: 2 }}
      />
      {/* Home */}
      <View className="flex-1 items-center">
        <AnimatedPressable
          scaleTo={0.92}
          onPress={() => navigateTo('home')}
          style={tabStyle}
          accessibilityLabel={NAV_LABELS.home}
        >
          {/* Filled Home Icon when active, Outline when inactive */}
          <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
            <Path
              d="M10.707 2.293C10.3165 1.90262 9.6835 1.90262 9.293 2.293L2.293 9.293C1.91403 9.68538 1.91945 10.3091 2.30518 10.6948C2.69092 11.0806 3.31462 11.086 3.707 10.707L4 10.414V17C4 17.5519 4.44808 18 5 18H7C7.55192 18 8 17.5519 8 17V15C8 14.4481 8.44808 14 9 14H11C11.5519 14 12 14.4481 12 15V17C12 17.5519 12.4481 18 13 18H15C15.5519 18 16 17.5519 16 17V10.414L16.293 10.707C16.6854 11.086 17.3091 11.0806 17.6948 10.6948C18.0806 10.3091 18.086 9.68538 17.707 9.293L10.707 2.293V2.293"
              fill={activeTab === 'home' ? '#1d61f2' : 'none'}
              stroke={activeTab === 'home' ? '#1d61f2' : '#8e95a2'}
              strokeWidth={1.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <Text
            className={`text-[9.5px] leading-[12px] ${
              activeTab === 'home'
                ? 'font-bold text-[#1d61f2]'
                : 'font-medium text-[#8e95a2]'
            }`}
          >
            {NAV_LABELS.home}
          </Text>
        </AnimatedPressable>
      </View>

      {/* Orders */}
      <View className="flex-1 items-center">
        <AnimatedPressable
          scaleTo={0.92}
          onPress={() => navigateTo('transactions')}
          style={tabStyle}
          accessibilityLabel={NAV_LABELS.orders}
        >
          {activeTab === 'transactions' ? (
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M10.5 3A1.501 1.501 0 0 0 9 4.5h6A1.5 1.5 0 0 0 13.5 3h-3Zm-2.693.178A3 3 0 0 1 10.5 1.5h3a3 3 0 0 1 2.694 1.678c.497.042.992.092 1.486.15 1.497.173 2.57 1.46 2.57 2.929V19.5a3 3 0 0 1-3 3H6.75a3 3 0 0 1-3-3V6.257c0-1.47 1.073-2.756 2.57-2.93.493-.057.989-.107 1.487-.15Z"
                fill="#1d61f2"
              />
            </Svg>
          ) : (
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184"
                stroke="#8e95a2"
                strokeWidth={1.55}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          )}
          <Text
            className={`text-[9.5px] leading-[12px] ${
              activeTab === 'transactions'
                ? 'font-bold text-[#1d61f2]'
                : 'font-medium text-[#8e95a2]'
            }`}
          >
            {NAV_LABELS.orders}
          </Text>
        </AnimatedPressable>
      </View>

      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={ACTION_LABELS.addOrder}
        onPress={openAddOrder}
        style={{ width: 72, alignItems: 'center', gap: 5, opacity: isBlacklisted ? 0.5 : 1 }}
      >
        <View
          ref={addOrderFabRef}
          collapsable={false}
          className="h-[54px] w-[54px] items-center justify-center rounded-full bg-[#1d61f2]"
          style={supportsBoxShadow ? { boxShadow: '0px 4px 8px rgba(29, 97, 242, 0.16)' } : { elevation: 3 }}
        >
          <View className="absolute h-[2px] w-5 rounded-full bg-white" />
          <View className="absolute h-5 w-[2px] rounded-full bg-white" />
        </View>
        <Text className="text-[11px] font-semibold leading-[14px] text-[#1d61f2]">
          {ACTION_LABELS.addOrder}
        </Text>
      </AnimatedPressable>

      {/* Alerts */}
      <View className="flex-1 items-center">
        <AnimatedPressable
          scaleTo={0.92}
          onPress={() => navigateTo('notifications')}
          style={tabStyle}
          accessibilityLabel={NAV_LABELS.alerts}
        >
          <View className="relative">
            {activeTab === 'notifications' ? (
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M5.25 9a6.75 6.75 0 0 1 13.5 0v.75c0 2.123.8 4.057 2.118 5.52a.75.75 0 0 1-.297 1.206c-1.544.57-3.16.99-4.831 1.243a3.75 3.75 0 1 1-7.48 0 24.585 24.585 0 0 1-4.831-1.244.75.75 0 0 1-.298-1.205A8.217 8.217 0 0 0 5.25 9.75V9Zm4.502 8.9a2.25 2.25 0 1 0 4.496 0 25.057 25.057 0 0 1-4.496 0Z"
                  fill="#1d61f2"
                />
              </Svg>
            ) : (
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
                  stroke="#8e95a2"
                  strokeWidth={1.55}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            )}

            {/* Notification Badge Dot (matching Figma 8px #f43f5e dot) */}
            {unreadCount > 0 && (
              <View className="absolute -top-[1px] -right-[2px] w-[7px] h-[7px] rounded-full bg-[#f43f5e] border border-white" />
            )}
          </View>
          <Text
            className={`text-[9.5px] leading-[12px] ${
              activeTab === 'notifications'
                ? 'font-bold text-[#1d61f2]'
                : 'font-medium text-[#8e95a2]'
            }`}
          >
            {NAV_LABELS.alerts}
          </Text>
        </AnimatedPressable>
      </View>

      {/* Profile */}
      <View className="flex-1 items-center">
        <AnimatedPressable
          scaleTo={0.92}
          onPress={() => navigateTo('profile')}
          style={tabStyle}
          accessibilityLabel={NAV_LABELS.profile}
        >
          <View
            className="w-[19px] h-[19px] rounded-full items-center justify-center my-px"
            style={{
              backgroundColor:
                activeTab === 'profile' ? '#1d61f2' : 'transparent',
              borderWidth: 1.35,
              borderColor:
                activeTab === 'profile' ? '#1d61f2' : '#8e95a2',
            }}
          >
            <Text
              className="text-[8.5px] font-bold tracking-tight"
              style={{
                color: activeTab === 'profile' ? '#ffffff' : '#64748b',
                includeFontPadding: false,
                textAlign: 'center',
              }}
            >
              {userInitials}
            </Text>
          </View>
          <Text
            className={`text-[9.5px] leading-[12px] ${
              activeTab === 'profile'
                ? 'font-bold text-[#1d61f2]'
                : 'font-medium text-[#8e95a2]'
            }`}
          >
            {NAV_LABELS.profile}
          </Text>
        </AnimatedPressable>
      </View>
    </View>
  );
};

export const BottomNav = React.memo(BottomNavBase);

export default BottomNav;
