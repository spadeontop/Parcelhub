import { useCallback, useMemo } from 'react';
import { SESSION_EXPIRED_ERROR } from '../constants/terminology';
import { useQueryClient } from '@tanstack/react-query';
import {
  CustomerInitOrderRes,
  CustomerUpdateOrderReq,
  CustomerUpdateOrderRes,
  CustomerClaimOrderRes,
  CustomerCancelOrderReq,
  CustomerCancelOrderRes,
  CustomerInitiateRefundReq,
  CustomerInitiateRefundRes,
  CustomerOrderDetail,
  CustomerOrderSummary,
  CustomerListOrdersQueryParams,
  OrderStatus,
} from '../types/api';
import { orderApi } from '../services/orderApi';
import { customerQueryKeys } from '../query/queryClient';
import {
  useCustomerInfiniteOrdersQuery,
  useCustomerOrdersQuery,
} from '../query/useCustomerQueries';
import { v1Storage } from '../utils/storage';
import { useAuthSession } from '../context/AuthSessionContext';
import { useNavigationUi } from '../context/NavigationAndUiContext';
import { useToast } from '../context/ToastContext';
import { useOrderDraft } from '../context/OrderDraftContext';

/**
 * Subscribes to the customer's orders list via TanStack Query and provides `refetchOrders`.
 * Live updates are driven by Supabase Realtime WebSockets (no periodic polling).
 */
export const useCustomerOrders = () => {
  const { authToken } = useAuthSession();
  const queryClient = useQueryClient();

  const ordersQuery = useCustomerOrdersQuery(authToken, undefined, {
    refetchInterval: false,
  });

  const orders = useMemo<readonly CustomerOrderSummary[]>(
    () => ordersQuery.data ?? [],
    [ordersQuery.data]
  );

  const refetchOrders = useCallback(
    async (query?: CustomerListOrdersQueryParams): Promise<void> => {
      const token = authToken || (await v1Storage.getAuthToken());
      if (!token) return;

      try {
        await queryClient.fetchQuery({
          queryKey: customerQueryKeys.ordersList(query),
          queryFn: async () => {
            const res = await orderApi.listOrders(token, query);
            return res.orders || [];
          },
          staleTime: 0,
        });
        if (!query) {
          void queryClient.invalidateQueries({
            queryKey: customerQueryKeys.ordersInfinite(),
          });
        }
      } catch {
        // 401 is handled centrally by apiClient unauthorizedHandler
      }
    },
    [authToken, queryClient]
  );

  return {
    orders,
    isLoading: ordersQuery.isLoading,
    isFetching: ordersQuery.isFetching,
    refetchOrders,
  };
};

/**
 * Paginated infinite-scroll orders list (20 items per status per page) for TransactionsScreen.
 */
export const useInfiniteCustomerOrders = () => {
  const { authToken } = useAuthSession();
  const query = useCustomerInfiniteOrdersQuery(authToken);

  const orders = useMemo<readonly CustomerOrderSummary[]>(() => {
    const pages = query.data?.pages ?? [];
    const seen = new Set<string>();
    const deduped: CustomerOrderSummary[] = [];

    for (const page of pages) {
      for (const order of page.orders || []) {
        if (!seen.has(order.id)) {
          seen.add(order.id);
          deduped.push(order);
        }
      }
    }

    return deduped;
  }, [query.data?.pages]);

  const firstPage = query.data?.pages?.[0];
  const totalOrders = firstPage?.totalOrders ?? orders.length;
  const statusCounts = firstPage?.statusCounts ?? {};

  return {
    orders,
    totalOrders,
    statusCounts,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    fetchNextPage: query.fetchNextPage,
    refetch: query.refetch,
  };
};

const ALPHA_NAME_REGEX = /^[A-Za-z\s]+$/;

function getCleanRecipientName(value?: string | null): string | null {
  const normalized = value?.trim().replace(/\s+/g, ' ');
  if (!normalized || !ALPHA_NAME_REGEX.test(normalized)) {
    return null;
  }
  return normalized;
}

/**
 * Provides imperative order workflow mutations (initialize, confirm, fetch detail, claim).
 */
export const useCustomerOrderActions = () => {
  const { authToken, customer } = useAuthSession();
  const queryClient = useQueryClient();
  const {
    setActiveScreen,
    setSelectedOrderId,
    setSelectedOrderTicketCode,
    setSelectedOrderIsPrepaid,
  } = useNavigationUi();
  const { showToast } = useToast();
  const { orderDraft, updateOrderDraft, clearOrderDraft } = useOrderDraft();

  const initializeCustomerOrder = useCallback(
    async (imageUrl: string): Promise<CustomerInitOrderRes> => {
      let token = authToken;
      if (!token) token = await v1Storage.getAuthToken();
      if (!token) {
        showToast('Session expired. Please sign in again.');
        setActiveScreen('login');
        throw new Error(SESSION_EXPIRED_ERROR);
      }

      const res = await orderApi.initializeOrder(token, imageUrl);

      const defaultRecipient = customer
        ? `${customer.firstName || ''} ${customer.lastName || ''}`.trim()
        : '';

      const autofill = res.autofill;
      // Recipient name auto-fill priority:
      // 1. Clean (uncensored) AI waybill scan
      // 2. Locally cached recipient name from last created/payment-required order
      // 3. Logged-in customer's account name
      const aiRecipient = getCleanRecipientName(autofill?.recipientName);
      const cachedRecipient = aiRecipient
        ? null
        : getCleanRecipientName(await v1Storage.getLastRecipientName());
      const resolvedRecipient = aiRecipient || cachedRecipient || defaultRecipient;

      updateOrderDraft({
        orderId: res.orderId,
        ticketCode: res.ticketCode,
        imageUrl,
        recipientName: resolvedRecipient,
        trackingId: autofill?.trackingId || '',
        productName: autofill?.productName || '',
        price: typeof autofill?.price === 'number' ? autofill.price : undefined,
        totalAmount: typeof autofill?.price === 'number' ? String(autofill.price) : '',
        trackingIdLocked: Boolean(autofill?.trackingIdLocked && autofill?.trackingId),
        sourceApp: autofill?.sourceApp,
      });

      setSelectedOrderTicketCode(res.ticketCode);
      showToast(res.statusMessage || 'Receipt scanned and details filled.');
      return res;
    },
    [
      authToken,
      customer,
      showToast,
      updateOrderDraft,
      setSelectedOrderTicketCode,
      setActiveScreen,
    ]
  );

  const confirmCustomerOrder = useCallback(
    async (orderData: CustomerUpdateOrderReq['order']): Promise<CustomerUpdateOrderRes> => {
      const token = authToken || (await v1Storage.getAuthToken());
      if (!token) {
        setActiveScreen('login');
        throw new Error(SESSION_EXPIRED_ERROR);
      }

      const orderId = orderDraft.orderId;
      const ticketCode = orderDraft.ticketCode;
      if (!orderId) {
        showToast('No active draft order found. Please start again.');
        setActiveScreen('create_order');
        throw new Error('No active order ID');
      }

      try {
        const res = await orderApi.confirmOrder(token, orderId, orderData);
        const confirmedRecipient = getCleanRecipientName(orderData.recipientName);
        if (confirmedRecipient) {
          void v1Storage.setLastRecipientName(confirmedRecipient);
        }
        setSelectedOrderId(orderId);
        setSelectedOrderIsPrepaid(orderData.price === 0);
        if (ticketCode) {
          setSelectedOrderTicketCode(ticketCode);
        }
        const confirmedDetail: CustomerOrderDetail = {
          id: orderId,
          ticketCode: ticketCode ?? null,
          trackingId: orderData.trackingId,
          productName: orderData.productName,
          recipientName: orderData.recipientName,
          price: orderData.price,
          change: 0,
          status: 'PAYMENT_REQUIRED',
          statusTimeline: [
            {
              status: 'PAYMENT_REQUIRED',
              timestamp: new Date().toISOString(),
            },
          ],
          isClaimActive: false,
        };
        queryClient.setQueryData<CustomerOrderDetail>(
          customerQueryKeys.orderDetail(orderId),
          confirmedDetail
        );
        showToast(res.statusMessage || 'Order created successfully.');
        clearOrderDraft();
        void queryClient.invalidateQueries({
          queryKey: customerQueryKeys.orders(),
        });
        setActiveScreen('payment_verification');
        return res;
      } catch (err: any) {
        if (
          err?.statusCode === 400 &&
          (err?.error === 'OrderNotEditable' ||
            err?.message?.includes('Only PENDING_INITIALIZATION'))
        ) {
          showToast(err?.message || 'This order was already confirmed.');
          setSelectedOrderId(orderId);
          setSelectedOrderIsPrepaid(orderData.price === 0);
          if (ticketCode) {
            setSelectedOrderTicketCode(ticketCode);
          }
          clearOrderDraft();
          void queryClient.invalidateQueries({
            queryKey: customerQueryKeys.orders(),
          });
          setActiveScreen('payment_verification');
        }
        throw err;
      }
    },
    [
      authToken,
      queryClient,
      orderDraft.orderId,
      orderDraft.ticketCode,
      showToast,
      clearOrderDraft,
      setActiveScreen,
      setSelectedOrderId,
      setSelectedOrderTicketCode,
      setSelectedOrderIsPrepaid,
    ]
  );

  const fetchOrderDetail = useCallback(
    async (orderId: string): Promise<CustomerOrderDetail> => {
      const token = authToken || (await v1Storage.getAuthToken());
      if (!token) {
        setActiveScreen('login');
        throw new Error(SESSION_EXPIRED_ERROR);
      }
      const res = await orderApi.getOrder(token, orderId);
      return res.order;
    },
    [authToken, setActiveScreen]
  );

  const claimCustomerOrder = useCallback(
    async (orderId: string): Promise<CustomerClaimOrderRes> => {
      const token = authToken || (await v1Storage.getAuthToken());
      if (!token) {
        setActiveScreen('login');
        throw new Error(SESSION_EXPIRED_ERROR);
      }
      const res = await orderApi.claimOrder(token, orderId);
      showToast(res.statusMessage || 'Pickup pass ready.');
      return res;
    },
    [authToken, setActiveScreen, showToast]
  );

  const cancelCustomerOrder = useCallback(
    async (
      orderId: string,
      payload?: CustomerCancelOrderReq
    ): Promise<CustomerCancelOrderRes> => {
      const token = authToken || (await v1Storage.getAuthToken());
      if (!token) {
        setActiveScreen('login');
        throw new Error(SESSION_EXPIRED_ERROR);
      }
      const res = await orderApi.cancelOrder(token, orderId, payload);
      showToast(res.statusMessage || 'Order cancelled.');
      return res;
    },
    [authToken, setActiveScreen, showToast]
  );

  const initiateCustomerRefund = useCallback(
    async (
      orderId: string,
      payload?: CustomerInitiateRefundReq
    ): Promise<CustomerInitiateRefundRes> => {
      const token = authToken || (await v1Storage.getAuthToken());
      if (!token) {
        setActiveScreen('login');
        throw new Error(SESSION_EXPIRED_ERROR);
      }
      const res = await orderApi.initiateRefund(token, orderId, payload);
      showToast(res.statusMessage || 'Refund pass ready.');
      return res;
    },
    [authToken, setActiveScreen, showToast]
  );

  return {
    initializeCustomerOrder,
    confirmCustomerOrder,
    fetchOrderDetail,
    claimCustomerOrder,
    cancelCustomerOrder,
    initiateCustomerRefund,
  };
};
