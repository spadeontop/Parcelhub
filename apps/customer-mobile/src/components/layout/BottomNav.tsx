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
  justifyContent: 'flex-end',
  alignSelf: 'stretch',
  minHeight: 40,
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
  const { triggerHomeSpotlight, registerTarget } = useSpotlight();
  const lastHomeTapRef = useRef<number>(0);
  const addOrderFabRef = useRef<ComponentRef<typeof View>>(null);
  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    return registerTarget('bottom-nav-add-order', addOrderFabRef);
  }, [registerTarget]);

  const handleHomePress = () => {
    const now = Date.now();
    navigateTo('home');
    if (now - lastHomeTapRef.current <= 600) {
      lastHomeTapRef.current = 0;
      triggerHomeSpotlight();
    } else {
      lastHomeTapRef.current = now;
    }
  };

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
          {/* Filled Home Icon when active, Outline when inactive */}
          {activeTab === 'home' ? (
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
              <Path
                d="M10.707 2.293C10.3165 1.90262 9.6835 1.90262 9.293 2.293L2.293 9.293C1.91403 9.68538 1.91945 10.3091 2.30518 10.6948C2.69092 11.0806 3.31462 11.086 3.707 10.707L4 10.414V17C4 17.5519 4.44808 18 5 18H7C7.55192 18 8 17.5519 8 17V15C8 14.4481 8.44808 14 9 14H11C11.5519 14 12 14.4481 12 15V17C12 17.5519 12.4481 18 13 18H15C15.5519 18 16 17.5519 16 17V10.414L16.293 10.707C16.6854 11.086 17.3091 11.0806 17.6948 10.6948C18.0806 10.3091 18.086 9.68538 17.707 9.293L10.707 2.293V2.293"
                fill="#1d61f2"
              />
            </Svg>
          ) : (
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
              <Path
                d="M3 8.5L10 3L17 8.5V16C17 16.5523 16.5523 17 16 17H4C3.44772 17 3 16.5523 3 16V8.5Z"
                stroke="#8e95a2"
                strokeWidth={1.55}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M8 17V11H12V17"
                stroke="#8e95a2"
                strokeWidth={1.55}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          )}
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
          <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
            <Path
              d="M7.5 4.16667H5.83333C4.91286 4.16667 4.16667 4.91286 4.16667 5.83333V15.8333C4.16667 16.7538 4.91286 17.5 5.83333 17.5H14.1667C15.0871 17.5 15.8333 16.7538 15.8333 15.8333V5.83333C15.8333 4.91286 15.0871 4.16667 14.1667 4.16667H12.5M7.5 4.16667C7.5 5.08714 8.24619 5.83333 9.16667 5.83333H10.8333C11.7538 5.83333 12.5 5.08714 12.5 4.16667M7.5 4.16667C7.5 3.24619 8.24619 2.5 9.16667 2.5H10.8333C11.7538 2.5 12.5 3.24619 12.5 4.16667"
              strokeWidth={1.55}
              strokeLinecap="round"
              strokeLinejoin="round"
              stroke={activeTab === 'transactions' ? '#1d61f2' : '#8e95a2'}
            />
          </Svg>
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
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
              <Path
                d="M12.5 14.1667H16.6667L15.4958 12.9958C15.1783 12.6782 14.9999 12.2475 15 11.7983V9.16667C15.0003 7.04725 13.6647 5.15777 11.6667 4.45083V4.16667C11.6667 3.24681 10.9199 2.5 10 2.5C9.08014 2.5 8.33333 3.24681 8.33333 4.16667V4.45083C6.39167 5.1375 5 6.99 5 9.16667V11.7992C5 12.2475 4.82167 12.6783 4.50417 12.9958L3.33333 14.1667H7.5M12.5 14.1667V15C12.5 16.3798 11.3798 17.5 10 17.5C8.62021 17.5 7.5 16.3798 7.5 15V14.1667M12.5 14.1667H7.5"
                strokeWidth={1.55}
                strokeLinecap="round"
                strokeLinejoin="round"
                stroke={activeTab === 'notifications' ? '#1d61f2' : '#8e95a2'}
              />
            </Svg>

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
