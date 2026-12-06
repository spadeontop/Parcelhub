import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { JWTToken, RealtimeOrderSignal } from '../types/api';
import { customerQueryKeys } from '../query/queryClient';
import { notificationApi } from '../services/notificationApi';
import {
  requestNotificationPermission,
  getFcmDeviceToken,
  setupFcmForegroundListener,
  setupFcmNotificationOpenedListener,
  checkInitialNotification,
  setupFcmTokenRefreshListener,
  RemoteFcmMessage,
} from '../services/fcmService';
import { v1Storage } from '../utils/storage';
import { formatOrderDate } from '../utils/date';
import { getOrderNotificationCopy } from '../utils/statusHelpers';
import { useAuthSession } from './AuthSessionContext';
import { useNavigationUi } from './NavigationAndUiContext';
import { useToast } from './ToastContext';
import { useCustomerOrders } from '../hooks/useCustomerOrders';
import { useOrderRealtimeSync } from '../realtime/useOrderRealtimeSync';

export type CustomerNotification = {
  readonly id: string;
  readonly orderId?: string;
  readonly ticketCode?: string | null;
  readonly title: string;
  readonly body: string;
  readonly time: string;
  readonly unread: boolean;
};

export type OrderSignalListener = (signal: RealtimeOrderSignal) => void;

export type NotificationsContextType = {
  readonly notifications: readonly CustomerNotification[];
  readonly openNotification: (notification: CustomerNotification) => void;
  readonly markAllNotificationsAsRead: () => void;
  readonly notificationsEnabled: boolean;
  readonly togglePushNotifications: () => Promise<void>;
  readonly isRealtimeSubscribed: boolean;
  readonly subscribeToOrderSignals: (listener: OrderSignalListener) => () => void;
};

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);
const NO_READ_NOTIFICATION_IDS: ReadonlySet<string> = new Set();

/**
 * Manages derived in-app order notifications, unread state, and FCM push lifecycle listeners.
 */
export const NotificationsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const { authToken, customer, sessionStatus, signOutCustomer } = useAuthSession();
  const customerId = sessionStatus === 'authenticated' ? customer?.id : undefined;
  const { navigateTo, selectedOrderId } = useNavigationUi();
  const { showToast } = useToast();
  const { orders } = useCustomerOrders();
  const orderSignalListenersRef = useRef<Set<OrderSignalListener>>(new Set());

  const handleOrderSignal = useCallback((signal: RealtimeOrderSignal) => {
    orderSignalListenersRef.current.forEach((listener) => {
      try {
        listener(signal);
      } catch (err) {
        console.warn('[Realtime] Order signal listener error:', err);
      }
    });
  }, []);

  const subscribeToOrderSignals = useCallback((listener: OrderSignalListener) => {
    orderSignalListenersRef.current.add(listener);
    return () => {
      orderSignalListenersRef.current.delete(listener);
    };
  }, []);

  const { isRealtimeSubscribed, invalidateOrdersListCoalesced } = useOrderRealtimeSync({
    authToken,
    isAuthenticated: sessionStatus === 'authenticated',
    selectedOrderId,
    orders,
    onUnauthorized: signOutCustomer,
    onOrderSignal: handleOrderSignal,
  });

  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);
  const [readCache, setReadCache] = useState<{
    customerId: string;
    ids: ReadonlySet<string>;
  }>();
  const readNotificationIds = readCache && readCache.customerId === customerId
    ? readCache.ids
    : NO_READ_NOTIFICATION_IDS;

  const mergeReadIds = useCallback((id: string, ids: readonly string[]) => {
    setReadCache((previous) => ({
      customerId: id,
      ids: new Set([...(previous?.customerId === id ? previous.ids : []), ...ids]),
    }));
  }, []);

  useEffect(() => {
    v1Storage
      .getPushNotificationsEnabled()
      .then(setNotificationsEnabled)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!customerId) return;
    let active = true;
    void v1Storage.getReadNotificationIds(customerId).then((ids) => {
      if (active) mergeReadIds(customerId, ids);
    });
    return () => {
      active = false;
    };
  }, [customerId, mergeReadIds]);

  const registerDevicePushToken = useCallback(async (tokenToAuth: JWTToken) => {
    try {
      const hasPermission = await requestNotificationPermission();
      if (!hasPermission) {
        return;
      }
      const fcmToken = await getFcmDeviceToken();
      if (fcmToken) {
        await notificationApi.uploadToken(fcmToken, tokenToAuth);
      }
    } catch (err) {
      console.warn('[FCM] Push token registration warning:', err);
    }
  }, []);

  useEffect(() => {
    if (authToken && notificationsEnabled) {
      registerDevicePushToken(authToken);
    }
  }, [authToken, notificationsEnabled, registerDevicePushToken]);

  useEffect(() => {
    if (!authToken) return;

    const handleNotificationRoute = (message: RemoteFcmMessage) => {
      const orderId = message.data?.orderId || message.data?.notifId;
      const status = message.data?.status;
      if (orderId) {
        if (status === 'READY_TO_CLAIM') {
          navigateTo('qr_screen', { orderId });
        } else {
          navigateTo('order_details', { orderId });
        }
      } else {
        navigateTo('notifications');
      }
    };

    const unsubForeground = setupFcmForegroundListener((message: RemoteFcmMessage) => {
      const title = message.notification?.title || 'Order Update';
      const body = message.notification?.body || 'Your order status has been updated.';
      showToast(`📦 ${title}: ${body}`);
      if (!isRealtimeSubscribed) {
        invalidateOrdersListCoalesced();
        const notifOrderId = message.data?.orderId || message.data?.notifId;
        if (notifOrderId) {
          void queryClient.invalidateQueries({
            queryKey: customerQueryKeys.orderDetail(notifOrderId),
          });
        }
        if (selectedOrderId && selectedOrderId !== notifOrderId) {
          void queryClient.invalidateQueries({
            queryKey: customerQueryKeys.orderDetail(selectedOrderId),
          });
        }
      }
    });

    const unsubOpened = setupFcmNotificationOpenedListener(handleNotificationRoute);
    checkInitialNotification(handleNotificationRoute);

    const unsubRefresh = setupFcmTokenRefreshListener(async (newToken: string) => {
      if (authToken && notificationsEnabled) {
        try {
          await notificationApi.uploadToken(newToken, authToken);
        } catch (e) {
          console.warn('[FCM] Error updating refreshed token:', e);
        }
      }
    });

    return () => {
      unsubForeground();
      unsubOpened();
      unsubRefresh();
    };
  }, [
    authToken,
    notificationsEnabled,
    showToast,
    isRealtimeSubscribed,
    invalidateOrdersListCoalesced,
    navigateTo,
    queryClient,
    selectedOrderId,
  ]);

  const togglePushNotifications = useCallback(async () => {
    const nextVal = !notificationsEnabled;
    setNotificationsEnabled(nextVal);
    await v1Storage.setPushNotificationsEnabled(nextVal);

    if (nextVal) {
      if (authToken) {
        const hasPerm = await requestNotificationPermission();
        if (hasPerm) {
          const token = await getFcmDeviceToken();
          if (token) {
            await notificationApi.uploadToken(token, authToken);
          }
          showToast('Push notifications enabled.');
        } else {
          showToast('Notification permission is disabled in device settings.');
        }
      }
    } else {
      if (authToken) {
        try {
          await notificationApi.deleteToken(authToken);
        } catch {}
      }
      showToast('Push notifications disabled.');
    }
  }, [notificationsEnabled, authToken, showToast]);

  const notifications = useMemo<readonly CustomerNotification[]>(() => {
    return orders.map((o) => {
      const { title, body } = getOrderNotificationCopy({
        status: o.status,
        productName: o.productName,
        price: o.price,
        isRefundEligible: o.isRefundEligible,
        isRefunded: o.isRefunded,
      });

      const notifId = `${o.id}_${o.status}`;
      return {
        id: notifId,
        orderId: o.id,
        ticketCode: o.ticketCode,
        title,
        body,
        time: formatOrderDate(o.timestamp),
        unread: !readNotificationIds.has(notifId),
      };
    });
  }, [orders, readNotificationIds]);

  const markNotificationsAsRead = useCallback((ids: readonly string[]) => {
    if (!customerId || ids.length === 0) return;
    mergeReadIds(customerId, ids);
    void v1Storage.addReadNotificationIds(customerId, ids);
  }, [customerId, mergeReadIds]);

  const openNotification = useCallback((notification: CustomerNotification) => {
    if (notification.unread) markNotificationsAsRead([notification.id]);
    const orderId = notification.orderId?.trim();
    if (orderId) {
      navigateTo('order_details', { orderId, ticketCode: notification.ticketCode ?? null });
    }
  }, [markNotificationsAsRead, navigateTo]);

  const markAllNotificationsAsRead = useCallback(() => {
    const unreadIds = notifications.filter((notification) => notification.unread).map(({ id }) => id);
    markNotificationsAsRead(unreadIds);
  }, [markNotificationsAsRead, notifications]);

  const value = useMemo<NotificationsContextType>(
    () => ({
      notifications,
      openNotification,
      markAllNotificationsAsRead,
      notificationsEnabled,
      togglePushNotifications,
      isRealtimeSubscribed,
      subscribeToOrderSignals,
    }),
    [
      notifications,
      openNotification,
      markAllNotificationsAsRead,
      notificationsEnabled,
      togglePushNotifications,
      isRealtimeSubscribed,
      subscribeToOrderSignals,
    ]
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
};

export const useNotifications = (): NotificationsContextType => {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
};
