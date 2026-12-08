import React, { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Modal,
} from 'react-native';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useAddOrder } from '../../hooks/useAddOrder';
import { useAuthSession } from '../../context/AuthSessionContext';
import { useSpotlight } from '../../context/SpotlightContext';
import { useCustomerOrders } from '../../hooks/useCustomerOrders';
import { AppHeader } from '../layout/AppHeader';
import { ActiveParcelCard } from '../home/ActiveParcelCard';
import { SkeletonGroup } from '../common/Skeleton';
import { HomeScreenSkeleton } from '../home/HomeScreenSkeleton';
import { HOME_CARD_SHADOW } from '../home/homeStyles';
import { formatOrderDate } from '../../utils/date';
import {
  getStatusPillStyles,
  getStatusShortLabel,
} from '../../utils/statusHelpers';
import {
  HUB_INFO,
  ORDER_FALLBACKS,
  SECTION_TITLES,
} from '../../constants/terminology';
import {
  measureTargetRef,
  TUTORIAL_MOCK_ORDERS,
  useSpotlightReplay,
  type SpotlightTourEntry,
} from '../onboarding';
import { WelcomeOnboardingFlow } from '../onboarding/welcome';
import { CustomerOrderSummary, TransactionFilter } from '../../types/api';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Create a new order',
    desc: 'Upload your delivery receipt screenshot before the courier arrives.',
  },
  {
    step: '02',
    title: 'We receive your parcel',
    desc: 'Pay at the hub if COD, then get alerted once your parcel arrives safely.',
  },
  {
    step: '03',
    title: 'Claim with your Pickup Pass',
    desc: 'Start your claim at the hub counter and show your QR Pickup Pass.',
  },
] as const;

const MovingTruckIcon: React.FC<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}> = ({ size = 20, color = '#2563eb', strokeWidth = 1.9 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M1.5 9.5h2.5M1 13h2"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
    <Path
      d="M6.5 6.5h8v9.5h-9V7.5a1 1 0 0 1 1-1Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <Path
      d="M14.5 9.5h3.7c.55 0 1.06.3 1.33.78l1.67 2.92c.2.35.3.74.3 1.14V16h-7V9.5Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <Circle
      cx="8.8"
      cy="16.5"
      r="1.9"
      fill="#ffffff"
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <Circle
      cx="18"
      cy="16.5"
      r="1.9"
      fill="#ffffff"
      stroke={color}
      strokeWidth={strokeWidth}
    />
  </Svg>
);

export const HomeScreen: React.FC = () => {
  const { navigateTo, activeScreen } = useNavigationUi();
  const { openAddOrder, isBlacklisted } = useAddOrder();
  const { customer, refetchProfile } = useAuthSession();
  const {
    startFirstTimeTour,
    isTutorialMode,
    measureRegisteredTarget,
  } = useSpotlight();
  const { orders, isLoading, refetchOrders } = useCustomerOrders();
  const [refreshing, setRefreshing] = useState(false);
  // Test-branch trigger: show standalone welcome onboarding every time Home renders
  const [showWelcomePreview, setShowWelcomePreview] = useState(true);

  // Single data boundary for onboarding tutorial: swap in deterministic mock orders
  // without mutating OrderContext or scattering tutorial checks across child components.
  const displayOrders = isTutorialMode ? TUTORIAL_MOCK_ORDERS : orders;

  // Refs for measuring Home tutorial targets (Active Parcel -> Status Buckets -> BottomNav center +)
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const activeCardRef = useRef<ComponentRef<typeof View>>(null);
  const statusBarRef = useRef<ComponentRef<typeof View>>(null);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchOrders(), refetchProfile()]);
    setRefreshing(false);
  };

  const isInitialLoading = !isTutorialMode && isLoading && orders.length === 0;

  const {
    spotlightOrder,
    recentFeedOrders,
    readyCount,
    unpaidCount,
    awaitingCount,
  } = useMemo(() => {
    const ready: CustomerOrderSummary[] = [];
    const unpaid: CustomerOrderSummary[] = [];
    const awaiting: CustomerOrderSummary[] = [];
    let activeClaim: CustomerOrderSummary | null = null;

    for (const order of displayOrders) {
      if (order.status === 'READY_TO_CLAIM') {
        ready.push(order);
        if (order.isClaimActive && !activeClaim) {
          activeClaim = order;
        }
      } else if (order.status === 'PAYMENT_REQUIRED') {
        unpaid.push(order);
      } else if (order.status === 'AWAITING_PARCEL') {
        awaiting.push(order);
      }
    }

    const active = [...ready, ...unpaid, ...awaiting];
    const spotlight =
      activeClaim || ready[0] || unpaid[0] || awaiting[0] || null;

    // Prioritize other active orders first, then fill with recent history so the list feels complete.
    const otherActive = spotlight
      ? active.filter((o) => o.id !== spotlight.id)
      : active;
    const otherActiveIds = new Set(otherActive.map((o) => o.id));
    const history = displayOrders.filter(
      (o) => o.id !== spotlight?.id && !otherActiveIds.has(o.id)
    );
    const combined = [...otherActive, ...history];
    const feed =
      combined.length > 0
        ? combined.slice(0, 4)
        : spotlight
          ? [spotlight]
          : [];

    return {
      spotlightOrder: spotlight,
      recentFeedOrders: feed,
      readyCount: ready.length,
      unpaidCount: unpaid.length,
      awaitingCount: awaiting.length,
    };
  }, [displayOrders]);

  const openOrder = useCallback(
    (order: CustomerOrderSummary) => {
      navigateTo('order_details', {
        orderId: order.id,
        ticketCode: order.ticketCode,
      });
    },
    [navigateTo]
  );

  const openFilteredOrders = useCallback(
    (filter: TransactionFilter) => {
      navigateTo('transactions', { filter });
    },
    [navigateTo]
  );

  const homeTourEntries = useMemo<readonly SpotlightTourEntry[]>(
    () => [
      {
        step: {
          id: 'home-active-parcel',
          title: 'Your Priority Parcel',
          description:
            'Your most urgent parcel appears here with a quick action to claim or pay.',
          shape: 'rect',
          placement: 'below',
          padding: 4,
          startRadiusFactor: 0.48,
        },
        measure: () => measureTargetRef(activeCardRef),
      },
      {
        step: {
          id: 'home-status-buckets',
          title: 'Quick Status Overview',
          description:
            'See Ready, Awaiting, and Unpaid counts. Tap any number to filter orders.',
          shape: 'rect',
          placement: 'below',
          padding: 4,
        },
        measure: () => measureTargetRef(statusBarRef),
      },
      {
        step: {
          id: 'home-create-order-fab',
          title: 'Create a New Order',
          description:
            'Tap + anytime to upload a receipt and track a new parcel.',
          ctaLabel: 'Got It',
          shape: 'circle',
          placement: 'above',
          padding: 4,
          onTargetPress: openAddOrder,
        },
        measure: () => measureRegisteredTarget('bottom-nav-add-order'),
      },
    ],
    [measureRegisteredTarget, openAddOrder]
  );

  // First-time user onboarding: auto-trigger once for brand-new accounts with zero orders
  const homeTourEntriesRef = useRef(homeTourEntries);
  homeTourEntriesRef.current = homeTourEntries;

  useEffect(() => {
    const customerId = customer?.id;
    if (
      activeScreen !== 'home' ||
      isLoading ||
      orders.length > 0 ||
      !customerId
    ) {
      return;
    }

    const timer = setTimeout(() => {
      void startFirstTimeTour({
        customerId,
        partId: 'home',
        entries: homeTourEntriesRef.current,
        useMockData: true,
        onBeforeStart: () => {
          scrollViewRef.current?.scrollTo({ y: 0, animated: false });
        },
      });
    }, 280);

    return () => clearTimeout(timer);
  }, [activeScreen, customer?.id, isLoading, orders.length, startFirstTimeTour]);

  useSpotlightReplay({
    partId: 'home',
    isActiveScreen: activeScreen === 'home',
    isReady: !isLoading,
    entriesRef: homeTourEntriesRef,
    useMockData: true,
    delayMs: 240,
    onBeforeStart: () => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    },
  });
  const summaryBuckets: ReadonlyArray<{
    filter: TransactionFilter;
    label: string;
    count: number;
    iconColor: string;
    renderIcon: (color: string) => React.ReactNode;
  }> = [
    {
      filter: 'READY_TO_CLAIM',
      label: getStatusShortLabel('READY_TO_CLAIM'),
      count: readyCount,
      iconColor: '#059669',
      renderIcon: (color) => (
        <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
          <Path
            d="M9 12.75L11.25 15L15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ),
    },
    {
      filter: 'AWAITING_PARCEL',
      label: getStatusShortLabel('AWAITING_PARCEL'),
      count: awaitingCount,
      iconColor: '#2563eb',
      renderIcon: (color) => (
        <MovingTruckIcon size={21} color={color} strokeWidth={1.9} />
      ),
    },
    {
      filter: 'PAYMENT_REQUIRED',
      label: getStatusShortLabel('PAYMENT_REQUIRED'),
      count: unpaidCount,
      iconColor: '#d97706',
      renderIcon: (color) => (
        <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
          <Rect
            x="2.5"
            y="5.5"
            width="19"
            height="13"
            rx="2.5"
            stroke={color}
            strokeWidth={1.95}
          />
          <Path
            d="M2.5 10h19M6.5 14.5h4"
            stroke={color}
            strokeWidth={1.95}
            strokeLinecap="round"
          />
        </Svg>
      ),
    },
  ];

  return (
    <View className="flex-1 bg-[#2563eb]">
      {/* Brand Header */}
      <AppHeader
        title={HUB_INFO.brandName}
        subtitle={HUB_INFO.name}
        subtitleUppercase={false}
        showLogo
        statusDotColor="#10b981"
      />

      {/* Main Sheet */}
      <View className="flex-1 bg-[#f8fafc] rounded-t-[32px] overflow-hidden relative">
        <SkeletonGroup enabled={isInitialLoading}>
          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            className="flex-1 px-5"
            contentContainerStyle={{ paddingTop: 20, paddingBottom: 112 }}
            refreshControl={
              !isInitialLoading ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#2563eb']}
                />
              ) : undefined
            }
          >
            {isInitialLoading ? (
              <HomeScreenSkeleton />
            ) : (
              <>
                {/* Suspension Notice (only if blacklisted) */}
                {isBlacklisted && (
                  <View className="rounded-2xl bg-[#fef2f2] border border-[#fecaca] px-4 py-3 mb-4">
                    <Text className="text-[12px] font-medium text-[#b91c1c] leading-[18px]">
                      {customer?.blacklistReason ||
                        'Your account is currently suspended from creating new orders.'}
                    </Text>
                  </View>
                )}

                {/* Focal Active Parcel Card */}
                <View ref={activeCardRef} collapsable={false}>
                  <ActiveParcelCard
                    order={spotlightOrder}
                    isLoading={false}
                    isBlacklisted={isBlacklisted}
                    onPressOrder={openOrder}
                    onCreateOrder={openAddOrder}
                  />
                </View>

                {/* Unified Minimalist Parcel Status Bar */}
                <View
                  ref={statusBarRef}
                  collapsable={false}
                  className="flex-row rounded-[20px] bg-white border border-[#edf2f7] py-3.5 mb-5"
                  style={HOME_CARD_SHADOW}
                >
                  {summaryBuckets.map((bucket, idx) => (
                    <TouchableOpacity
                      key={bucket.filter}
                      activeOpacity={0.75}
                      onPress={() => openFilteredOrders(bucket.filter)}
                      className="flex-1 items-center justify-center px-2"
                      style={
                        idx !== 0
                          ? { borderLeftWidth: 1, borderLeftColor: '#f1f5f9' }
                          : undefined
                      }
                    >
                      <View className="flex-row items-center gap-1.5">
                        {bucket.renderIcon(bucket.count === 0 ? '#94a3b8' : bucket.iconColor)}
                        <Text
                          className="text-[18px] font-bold tracking-tight"
                          style={{
                            color: bucket.count === 0 ? '#767676' : '#0f172a',
                          }}
                        >
                          {bucket.count}
                        </Text>
                      </View>
                      <Text
                        className="text-[11.5px] font-semibold mt-1"
                        style={{ color: bucket.count === 0 ? '#767676' : '#64748b' }}
                        numberOfLines={1}
                      >
                        {bucket.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Recent Activity or Onboarding Guide */}
                {recentFeedOrders.length > 0 ? (
                  <View>
                    <View className="flex-row items-center justify-between mb-2.5 px-1">
                      <Text className="text-[12px] font-bold text-[#64748b] uppercase tracking-[0.6px]">
                        {SECTION_TITLES.recentActivity}
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => openFilteredOrders('ALL')}
                        className="flex-row items-center gap-1"
                      >
                        <Text className="text-[12px] font-semibold text-[#2563eb]">
                          See all ({displayOrders.length})
                        </Text>
                        <Svg width={5} height={9} viewBox="0 0 6 10" fill="none">
                          <Path
                            d="M0.75 0.75L4.85 4.85L0.75 8.95"
                            stroke="#2563eb"
                            strokeWidth={1.7}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </Svg>
                      </TouchableOpacity>
                    </View>

                    <View
                      className="bg-white rounded-[20px] border border-[#edf2f7] px-4 py-1"
                      style={HOME_CARD_SHADOW}
                    >
                      {recentFeedOrders.map((order, idx) => {
                        const pillStyles = getStatusPillStyles(order.status);

                        return (
                          <TouchableOpacity
                            key={order.id}
                            activeOpacity={0.75}
                            onPress={() => openOrder(order)}
                            className="py-3 flex-row items-center justify-between"
                            style={
                              idx !== 0
                                ? { borderTopWidth: 1, borderTopColor: '#f1f5f9' }
                                : undefined
                            }
                          >
                            <View className="flex-1 pr-3">
                              <Text
                                className="text-[14px] font-semibold text-[#0f172a] leading-[19px]"
                                numberOfLines={1}
                                ellipsizeMode="tail"
                              >
                                {order.productName || ORDER_FALLBACKS.untitledOrder}
                              </Text>
                              <Text
                                className="text-[11.5px] font-medium text-[#64748b] mt-0.5"
                                numberOfLines={1}
                                ellipsizeMode="tail"
                              >
                                {formatOrderDate(order.timestamp)}
                              </Text>
                            </View>

                            <View className="flex-row items-center gap-2 shrink-0">
                              <View
                                className="px-2.5 py-1 rounded-full items-center justify-center"
                                style={pillStyles.containerStyle}
                              >
                                <Text
                                  className="text-[11px] font-semibold leading-[14px]"
                                  style={{ color: pillStyles.textColor }}
                                >
                                  {getStatusShortLabel(order.status, {
                                    isClaimActive: order.isClaimActive,
                                    isRefundEligible: order.isRefundEligible,
                                    isRefunded: order.isRefunded,
                                    isPrepaid: order.price === 0,
                                  })}
                                </Text>
                              </View>
                              <Svg width={5} height={9} viewBox="0 0 6 10" fill="none">
                                <Path
                                  d="M0.75 0.75L4.85 4.85L0.75 8.95"
                                  stroke="#cbd5e1"
                                  strokeWidth={1.6}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </Svg>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                ) : (
                  <View>
                    <Text className="text-[12px] font-bold text-[#64748b] uppercase tracking-[0.6px] mb-2.5 px-1">
                      {SECTION_TITLES.howPickupWorks}
                    </Text>
                    <View
                      className="bg-white rounded-[20px] border border-[#edf2f7] p-4"
                      style={HOME_CARD_SHADOW}
                    >
                      {HOW_IT_WORKS_STEPS.map((item, idx) => (
                        <View
                          key={item.step}
                          className="flex-row items-start"
                          style={idx !== 0 ? { marginTop: 14 } : undefined}
                        >
                          <Text className="text-[12px] font-bold text-[#2563eb] w-6 mt-0.5">
                            {item.step}
                          </Text>
                          <View className="flex-1 ml-1.5">
                            <Text className="text-[13.5px] font-semibold text-[#0f172a]">
                              {item.title}
                            </Text>
                            <Text className="text-[12px] text-[#64748b] mt-0.5 leading-[17px]">
                              {item.desc}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </SkeletonGroup>

      </View>

      <Modal
        visible={showWelcomePreview}
        animationType="fade"
        presentationStyle="fullScreen"
        onRequestClose={() => setShowWelcomePreview(false)}
      >
        <WelcomeOnboardingFlow
          onComplete={() => setShowWelcomePreview(false)}
          onSkip={() => setShowWelcomePreview(false)}
        />
      </Modal>
    </View>
  );
};

export default HomeScreen;
