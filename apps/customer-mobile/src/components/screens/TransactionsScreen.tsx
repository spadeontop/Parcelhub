import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { FilterPillBar, FilterPillOption } from '../common/FilterPillBar';
import { TabEmptyStateCard } from '../common/TabEmptyStateCard';
import { AppHeader } from '../layout/AppHeader';
import {
  OrderDateGroup,
  OrderDateGroupCard,
} from '../orders/OrderDateGroupCard';
import { TransactionsScreenSkeleton } from '../orders/TransactionsScreenSkeleton';
import { useAuthSession } from '../../context/AuthSessionContext';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useToast } from '../../context/ToastContext';
import { useInfiniteCustomerOrders } from '../../hooks/useCustomerOrders';
import { CustomerOrderSummary, TransactionFilter } from '../../types/api';
import { getOrderDateGroupMeta } from '../../utils/date';
import { getStatusLabel } from '../../utils/statusHelpers';
import { ACTION_LABELS, SCREEN_TITLES } from '../../constants/terminology';

export type { TransactionFilter };

const FILTERS: readonly TransactionFilter[] = [
  'ALL',
  'READY_TO_CLAIM',
  'AWAITING_PARCEL',
  'PAYMENT_REQUIRED',
  'CLAIMED',
  'CANCELLED',
  'REFUNDED',
];

const getFilterLabel = (filter: TransactionFilter): string =>
  filter === 'ALL' ? 'All' : getStatusLabel(filter);

export const TransactionsScreen: React.FC = () => {
  const {
    navigateTo,
    transactionFilter,
    setTransactionFilter,
  } = useNavigationUi();
  const { customer } = useAuthSession();
  const { showToast } = useToast();
  const {
    orders,
    totalOrders,
    statusCounts,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteCustomerOrders();
  const [refreshing, setRefreshing] = useState(false);

  const isBlacklisted = Boolean(customer?.blacklisted);

  const filteredOrders = useMemo(
    () =>
      transactionFilter === 'ALL'
        ? orders
        : orders.filter((o) => o.status === transactionFilter),
    [orders, transactionFilter]
  );

  const groupedOrders = useMemo<readonly OrderDateGroup[]>(() => {
    const groups: Array<{
      key: string;
      title: string;
      isRecentDay: boolean;
      items: CustomerOrderSummary[];
    }> = [];
    const byKey = new Map<string, (typeof groups)[number]>();

    for (const order of filteredOrders) {
      const meta = getOrderDateGroupMeta(order.timestamp);
      let group = byKey.get(meta.key);
      if (!group) {
        group = {
          key: meta.key,
          title: meta.title,
          isRecentDay: meta.isRecentDay,
          items: [],
        };
        byKey.set(meta.key, group);
        groups.push(group);
      }
      group.items.push(order);
    }

    return groups;
  }, [filteredOrders]);

  const handleOpenOrder = useCallback(
    (order: CustomerOrderSummary) => {
      navigateTo('order_details', {
        orderId: order.id,
        ticketCode: order.ticketCode,
      });
    },
    [navigateTo]
  );

  const handleCreateOrder = useCallback(() => {
    if (isBlacklisted) {
      showToast(
        customer?.blacklistReason ||
          'Your account is currently suspended from creating new orders.'
      );
      return;
    }
    navigateTo('create_order');
  }, [customer?.blacklistReason, isBlacklisted, navigateTo, showToast]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } catch {
      // Ignored for pull to refresh
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  useEffect(() => {
    if (
      !isLoading &&
      transactionFilter !== 'ALL' &&
      (statusCounts[transactionFilter] ?? 0) === 0
    ) {
      setTransactionFilter('ALL');
    }
  }, [isLoading, statusCounts, transactionFilter, setTransactionFilter]);

  const filterOptions = useMemo<readonly FilterPillOption<TransactionFilter>[]>(
    () =>
      FILTERS.flatMap((filter) => {
        const count =
          filter === 'ALL' ? totalOrders : (statusCounts[filter] ?? 0);
        if (
          filter !== 'ALL' &&
          count === 0 &&
          !(isLoading && filter === transactionFilter)
        ) {
          return [];
        }
        return [
          {
            value: filter,
            label: getFilterLabel(filter),
            count,
          },
        ];
      }),
    [isLoading, statusCounts, totalOrders, transactionFilter]
  );

  const isInitialLoading = isLoading && orders.length === 0;
  const headerSubtitle =
    !isInitialLoading && totalOrders > 0
      ? `${totalOrders} ${totalOrders === 1 ? 'order' : 'orders'}`
      : SCREEN_TITLES.ordersEmptySubtitle;
  const isEmpty = !isInitialLoading && groupedOrders.length === 0;
  const showFilterBar = !isInitialLoading && filterOptions.length > 1;

  return (
    <View className="flex-1 bg-[#2563eb]">
      <StatusBar style="light" />

      {/* Top Header */}
      <AppHeader
        title={SCREEN_TITLES.orders}
        subtitle={headerSubtitle}
        subtitleUppercase={false}
      />

      {/* Main Sheet with Curved Transition */}
      <View
        className={`flex-1 rounded-t-[32px] pt-4 overflow-hidden relative ${
          isEmpty ? 'bg-[#f6f8fc]' : 'bg-[#f8fafc]'
        }`}
      >
        {showFilterBar && (
          <FilterPillBar
            value={transactionFilter}
            options={filterOptions}
            onChange={setTransactionFilter}
            accessibilityLabel="Filter orders"
          />
        )}

        {isInitialLoading ? (
          <TransactionsScreenSkeleton />
        ) : (
          <FlatList
            data={groupedOrders}
            keyExtractor={(group) => group.key}
            showsVerticalScrollIndicator={false}
            className="flex-1"
            contentContainerStyle={{
              paddingHorizontal: isEmpty ? 16 : 20,
              paddingBottom: 112,
            }}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) {
                void fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.3}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#2563eb']}
              />
            }
            ListEmptyComponent={
              <TabEmptyStateCard
                icon={
                  <Image
                    source={require('../../../assets/parcelhub/orders_empty_icon.svg')}
                    style={{ width: 28, height: 28 }}
                    contentFit="contain"
                  />
                }
                title="No orders yet"
                description="Your orders and parcel pickup history will appear here."
                actionLabel={ACTION_LABELS.newOrder}
                onAction={handleCreateOrder}
                actionOpacity={isBlacklisted ? 0.5 : 1}
              />
            }
            ListFooterComponent={
              isFetchingNextPage ? (
                <View className="py-4 items-center justify-center">
                  <ActivityIndicator size="small" color="#2563eb" />
                </View>
              ) : undefined
            }
            renderItem={({ item: group }) => (
              <OrderDateGroupCard
                group={group}
                onPressOrder={handleOpenOrder}
              />
            )}
          />
        )}

      </View>
    </View>
  );
};

export default TransactionsScreen;
