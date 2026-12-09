import React, { ComponentRef, useEffect, useMemo, useRef } from 'react';
import { Platform, View, Text, type ViewStyle } from 'react-native';
import { AlertsIcon, HomeIcon, OrdersIcon } from './NavIcons';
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
  onHomeDoublePress?: () => void;
}

const HOME_DOUBLE_PRESS_MS = 350;

const BottomNavBase: React.FC<BottomNavProps> = ({
  activeTab = 'home',
  onHomeDoublePress,
}) => {
  const { navigateTo } = useNavigationUi();
  const { openAddOrder, isBlacklisted } = useAddOrder();
  const { notifications } = useNotifications();
  const { customer } = useAuthSession();
  const { registerTarget } = useSpotlight();
  const addOrderFabRef = useRef<ComponentRef<typeof View>>(null);
  const lastHomePressRef = useRef<number>(0);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleHomePress = () => {
    const now = Date.now();
    if (now - lastHomePressRef.current <= HOME_DOUBLE_PRESS_MS) {
      lastHomePressRef.current = 0;
      navigateTo('home');
      onHomeDoublePress?.();
      return;
    }
    lastHomePressRef.current = now;
    navigateTo('home');
  };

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
          onPress={handleHomePress}
          style={tabStyle}
          accessibilityLabel={NAV_LABELS.home}
        >
          <HomeIcon active={activeTab === 'home'} />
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
          <OrdersIcon active={activeTab === 'transactions'} />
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
            <AlertsIcon active={activeTab === 'notifications'} />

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
