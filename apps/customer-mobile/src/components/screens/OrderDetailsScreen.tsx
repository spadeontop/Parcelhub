import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path } from 'react-native-svg';
import * as Clipboard from 'expo-clipboard';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useToast } from '../../context/ToastContext';
import { useAuthSession } from '../../context/AuthSessionContext';
import { useCustomerOrders, useCustomerOrderActions } from '../../hooks/useCustomerOrders';
import { customerQueryKeys } from '../../query/queryClient';
import { useCustomerOrderDetailQuery } from '../../query/useCustomerQueries';
import { QrCodeIcon } from '../common/Icons';
import { AppHeader } from '../layout/AppHeader';
import { StepTransition } from '../common/StepTransition';
import type { SlideDirection } from '../common/motion';
import { ConfirmationSubmitSection } from '../common/ConfirmationSubmitSection';
import { getStatusLabel } from '../../utils/statusHelpers';
import {
  ACTION_LABELS,
  HUB_INFO,
  ORDER_FALLBACKS,
  SCREEN_TITLES,
} from '../../constants/terminology';
import { buildCancelReasonPayload } from '../../utils/cancelReasonMapper';
import { useClaimCountdown } from '../orders/useClaimCountdown';
import { ClaimPassView } from '../orders/ClaimPassView';
import { OrderCancelledView } from '../orders/OrderCancelledView';
import { CancelOrderView, CANCELLATION_REASONS } from '../orders/CancelOrderView';
import { RefundPassView } from '../orders/RefundPassView';
import { OrderRefundedView } from '../orders/OrderRefundedView';
import { OrderRefundPendingView } from '../orders/OrderRefundPendingView';
import { OrderOverviewCard } from '../orders/OrderOverviewCard';
import { OrderHubCard } from '../orders/OrderHubCard';
import { OrderDetailsScreenSkeleton } from '../orders/OrderDetailsScreenSkeleton';
import { ReturnHomeLink } from '../orders/OrderDetailPrimitives';
import { CARD_SHADOW } from '../common/cardStyles';
import { OrderTimelineStepper } from '../orders/OrderTimelineStepper';
import {
  UNPAID_CANCELLATION_REASONS,
  UnpaidCancelOrderView,
} from '../orders/UnpaidCancelOrderView';

type UnpaidViewMode = 'details' | 'cancel' | 'cancelled';

export const OrderDetailsScreen: React.FC = () => {
  const {
    activeScreen,
    selectedOrderId,
    selectedOrderTicketCode,
    openPodModal,
    navigateTo,
    goBack,
  } = useNavigationUi();
  const { showToast } = useToast();
  const { authToken, customer } = useAuthSession();
  const { orders } = useCustomerOrders();
  const { claimCustomerOrder, cancelCustomerOrder, initiateCustomerRefund } =
    useCustomerOrderActions();

  const queryClient = useQueryClient();
  const {
    data: orderDetail,
    isLoading: isOrderDetailLoading,
    isFetching: isOrderDetailFetching,
    isPlaceholderData: isOrderDetailPlaceholder,
    isError: isOrderDetailError,
    refetch,
  } = useCustomerOrderDetailQuery(authToken, selectedOrderId);
  const resolvedOrderIdRef = useRef<string | null>(null);

  const [claimConfirmed, setClaimConfirmed] = useState<boolean>(false);
  const [isInitiatingClaim, setIsInitiatingClaim] = useState<boolean>(false);
  const [isClaimLocked, setIsClaimLocked] = useState<boolean>(false);
  const [isRefreshingRelease, setIsRefreshingRelease] = useState<boolean>(false);
  const [isPassDismissed, setIsPassDismissed] = useState<boolean>(false);
  const [isClaimSessionActive, setIsClaimSessionActive] = useState<boolean>(false);
  const [isPullRefreshing, setIsPullRefreshing] = useState<boolean>(false);
  const [unpaidViewMode, setUnpaidViewMode] = useState<UnpaidViewMode>('details');
  const [unpaidCancelReason, setUnpaidCancelReason] = useState<string>(UNPAID_CANCELLATION_REASONS[0]);
  const [cancelledTimeFallback, setCancelledTimeFallback] = useState<string>('—');
  const [awaitingViewMode, setAwaitingViewMode] = useState<'details' | 'cancel' | 'refund_pass'>(
    'details'
  );
  const [cancelReason, setCancelReason] = useState<string | null>(CANCELLATION_REASONS[0]);
  const [cancelNotes, setCancelNotes] = useState<string>('');
  const [cancelConfirmed, setCancelConfirmed] = useState<boolean>(false);
  const [isCancellingOrder, setIsCancellingOrder] = useState<boolean>(false);
  const [isInitiatingRefund, setIsInitiatingRefund] = useState<boolean>(false);
  const [isRefreshingRefund, setIsRefreshingRefund] = useState<boolean>(false);
  const [isRefundPassDismissed, setIsRefundPassDismissed] = useState<boolean>(false);
  const [isRefundSessionActive, setIsRefundSessionActive] = useState<boolean>(false);
  const [refundPendingConfirmed, setRefundPendingConfirmed] = useState<boolean>(false);

  // Hub status defaults to open
  const hubOpen = true;

  // Cached summary fallback
  const cachedSummary = orders.find(
    (o) => o.id === selectedOrderId || o.ticketCode === selectedOrderId
  );

  const detailQueryState = selectedOrderId
    ? queryClient.getQueryState(customerQueryKeys.orderDetail(selectedOrderId))
    : undefined;
  const hasRealDetail = Boolean(orderDetail) && !isOrderDetailPlaceholder;
  const isOutOfSyncWithSummary = Boolean(
    hasRealDetail &&
      orderDetail &&
      cachedSummary &&
      (cachedSummary.status !== orderDetail.status ||
        Boolean(cachedSummary.isClaimActive) !== Boolean(orderDetail.isClaimActive))
  );
  const isSyncingStaleDetail =
    Boolean(selectedOrderId) &&
    resolvedOrderIdRef.current !== selectedOrderId &&
    isOrderDetailFetching &&
    !isPullRefreshing &&
    (Boolean(detailQueryState?.isInvalidated) || isOutOfSyncWithSummary);
  const showSkeleton =
    Boolean(selectedOrderId) &&
    ((isOrderDetailLoading || !hasRealDetail) && !isOrderDetailError
      ? true
      : isSyncingStaleDetail || (isOrderDetailFetching && !hasRealDetail));
  const showInitialLoadError =
    Boolean(selectedOrderId) &&
    isOrderDetailError &&
    !hasRealDetail &&
    !isOrderDetailFetching;

  useEffect(() => {
    if (
      selectedOrderId &&
      hasRealDetail &&
      !isOrderDetailFetching &&
      !isOutOfSyncWithSummary
    ) {
      resolvedOrderIdRef.current = selectedOrderId;
    }
  }, [selectedOrderId, hasRealDetail, isOrderDetailFetching, isOutOfSyncWithSummary]);

  const orderId = orderDetail?.id || cachedSummary?.id || selectedOrderId || '';
  const ticketCode =
    selectedOrderTicketCode ||
    orderDetail?.ticketCode ||
    cachedSummary?.ticketCode ||
    '';
  const status = orderDetail?.status || cachedSummary?.status || 'PENDING_INITIALIZATION';
  const productName =
    orderDetail?.productName ||
    cachedSummary?.productName ||
    ORDER_FALLBACKS.untitledOrder;
  const recipientName =
    orderDetail?.recipientName ||
    (customer?.firstName
      ? `${customer.firstName} ${customer.lastName || ''}`.trim()
      : ORDER_FALLBACKS.recipient);
  const resolvedPrice = orderDetail?.price ?? cachedSummary?.price;
  const price = resolvedPrice ?? 0;
  const isPrepaid = resolvedPrice === 0;
  const amountReceived = orderDetail?.amountReceived ?? cachedSummary?.amountReceived ?? null;
  const change = orderDetail?.change ?? 0;
  const trackingNumber = orderDetail?.trackingId || cachedSummary?.trackingId || '—';
  const statusTimeline = orderDetail?.statusTimeline || [];

  const { remainingSecs, timeFormatted, startLocalWindow, resetCountdown } = useClaimCountdown({
    isClaimActive: orderDetail?.isClaimActive,
    claimExpiresAt: orderDetail?.claimExpiresAt,
    claimRemainingSeconds: orderDetail?.claimRemainingSeconds,
  });

  const {
    remainingSecs: refundRemainingSecs,
    timeFormatted: refundTimeFormatted,
    startLocalWindow: startRefundLocalWindow,
    resetCountdown: resetRefundCountdown,
  } = useClaimCountdown({
    isClaimActive: orderDetail?.isRefundActive,
    claimExpiresAt: orderDetail?.refundExpiresAt,
    claimRemainingSeconds: orderDetail?.refundRemainingSeconds,
  });

  // Reset local interaction state and countdown whenever the viewed order changes
  useEffect(() => {
    setClaimConfirmed(false);
    setIsClaimLocked(false);
    setIsInitiatingClaim(false);
    setIsPassDismissed(false);
    setIsClaimSessionActive(false);
    setUnpaidViewMode('details');
    setUnpaidCancelReason(UNPAID_CANCELLATION_REASONS[0]);
    setCancelledTimeFallback('—');
    setAwaitingViewMode('details');
    setCancelReason(CANCELLATION_REASONS[0]);
    setCancelNotes('');
    setCancelConfirmed(false);
    setIsCancellingOrder(false);
    setIsInitiatingRefund(false);
    setIsRefreshingRefund(false);
    setIsRefundPassDismissed(false);
    setIsRefundSessionActive(false);
    setRefundPendingConfirmed(false);
    resetCountdown();
    resetRefundCountdown();
  }, [selectedOrderId, resetCountdown, resetRefundCountdown]);

  const qrIdentifier = ticketCode || orderId || 'PARCELHUB-RELEASE';
  const isClaimed = status === 'CLAIMED';
  const isServerClaimActive = Boolean(orderDetail?.isClaimActive) && remainingSecs > 0;
  const isFocusedPassView =
    (isServerClaimActive || isClaimSessionActive) && !isPassDismissed;

  const isReleaseExpired =
    (status === 'READY_TO_CLAIM' || isFocusedPassView) &&
    remainingSecs === 0 &&
    !isClaimed &&
    !isInitiatingClaim &&
    !isRefreshingRelease;
  const isExpiringSoon =
    isFocusedPassView && !isClaimed && !isReleaseExpired && remainingSecs <= 60;

  const headerSubtitle = getStatusLabel(status, {
    isClaimActive: isServerClaimActive,
    isRefundEligible: orderDetail?.isRefundEligible,
    isRefunded: orderDetail?.isRefunded,
    isPrepaid,
  });

  // Transition animation values when entering focused pass view (Ready for Release)
  const passFadeAnim = useRef(new Animated.Value(isFocusedPassView ? 1 : 0)).current;
  const passSlideAnim = useRef(new Animated.Value(isFocusedPassView ? 0 : 12)).current;

  // Slide transition animation values for Awaiting Parcel cancel & refund flow
  const cancelFadeAnim = useRef(new Animated.Value(0)).current;
  const cancelSlideAnim = useRef(new Animated.Value(36)).current;
  const refundPassFadeAnim = useRef(new Animated.Value(0)).current;
  const refundPassSlideAnim = useRef(new Animated.Value(36)).current;

  const isServerRefundActive = Boolean(orderDetail?.isRefundActive) && refundRemainingSecs > 0;
  const isRefundCapableStatus =
    status === 'AWAITING_PARCEL' ||
    (status === 'CANCELLED' && Boolean(orderDetail?.isRefundEligible));
  const isAwaitingRefundPassView =
    isRefundCapableStatus &&
    (awaitingViewMode === 'refund_pass' ||
      ((isServerRefundActive || isRefundSessionActive) && !isRefundPassDismissed));
  const isAwaitingCancelView =
    status === 'AWAITING_PARCEL' && !isAwaitingRefundPassView && awaitingViewMode === 'cancel';
  const isRefundExpired =
    isAwaitingRefundPassView &&
    refundRemainingSecs === 0 &&
    !isInitiatingRefund &&
    !isRefreshingRefund;
  const isRefundExpiringSoon =
    isAwaitingRefundPassView && !isRefundExpired && refundRemainingSecs <= 60;

  useEffect(() => {
    if (isAwaitingCancelView) {
      cancelFadeAnim.setValue(0);
      cancelSlideAnim.setValue(36);
      Animated.parallel([
        Animated.timing(cancelFadeAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(cancelSlideAnim, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isAwaitingCancelView, cancelFadeAnim, cancelSlideAnim]);

  useEffect(() => {
    if (isAwaitingRefundPassView) {
      refundPassFadeAnim.setValue(0);
      refundPassSlideAnim.setValue(36);
      Animated.parallel([
        Animated.timing(refundPassFadeAnim, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(refundPassSlideAnim, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isAwaitingRefundPassView, refundPassFadeAnim, refundPassSlideAnim]);

  useEffect(() => {
    if (isFocusedPassView) {
      passFadeAnim.setValue(0);
      passSlideAnim.setValue(12);
      Animated.parallel([
        Animated.timing(passFadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(passSlideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isFocusedPassView, passFadeAnim, passSlideAnim]);

  const handleCloseFocusedPass = useCallback(() => {
    setClaimConfirmed(false);
    setIsClaimLocked(false);
    setIsInitiatingClaim(false);
    setIsPassDismissed(true);
    setIsClaimSessionActive(false);
  }, []);

  const isUnpaidCancelledView =
    !isFocusedPassView &&
    !isAwaitingRefundPassView &&
    ((status === 'CANCELLED' && !orderDetail?.isRefundEligible) ||
      unpaidViewMode === 'cancelled');
  const isCancelledRefundPendingView =
    !isFocusedPassView &&
    !isAwaitingRefundPassView &&
    status === 'CANCELLED' &&
    Boolean(orderDetail?.isRefundEligible) &&
    !orderDetail?.isRefunded;
  const isUnpaidCancelView =
    !isFocusedPassView && !isUnpaidCancelledView && unpaidViewMode === 'cancel';

  const unpaidSlideAnim = useRef(new Animated.Value(0)).current;
  const unpaidFadeAnim = useRef(new Animated.Value(1)).current;

  const animateUnpaidTransition = useCallback(
    (direction: 'forward' | 'back') => {
      unpaidSlideAnim.setValue(direction === 'forward' ? 28 : -28);
      unpaidFadeAnim.setValue(0.35);
      Animated.parallel([
        Animated.timing(unpaidSlideAnim, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(unpaidFadeAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [unpaidSlideAnim, unpaidFadeAnim]
  );

  const handleOpenUnpaidCancel = useCallback(() => {
    setUnpaidViewMode('cancel');
    animateUnpaidTransition('forward');
  }, [animateUnpaidTransition]);

  const handleKeepUnpaidOrder = useCallback(() => {
    setUnpaidViewMode('details');
    animateUnpaidTransition('back');
  }, [animateUnpaidTransition]);

  const handleConfirmUnpaidCancel = useCallback(async () => {
    if (isCancellingOrder || !orderId) return;
    setIsCancellingOrder(true);
    try {
      const payload = buildCancelReasonPayload(unpaidCancelReason, cancelNotes);
      await cancelCustomerOrder(orderId, payload);
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      setCancelledTimeFallback(now);
      await queryClient.invalidateQueries({ queryKey: customerQueryKeys.orders() });
      await refetch();
      setUnpaidViewMode('cancelled');
      animateUnpaidTransition('forward');
    } catch (err: any) {
      showToast(err?.message || 'Failed to cancel order.');
    } finally {
      setIsCancellingOrder(false);
    }
  }, [
    isCancellingOrder,
    orderId,
    unpaidCancelReason,
    cancelNotes,
    cancelCustomerOrder,
    queryClient,
    refetch,
    animateUnpaidTransition,
    showToast,
  ]);

  const handleOpenCancelOrder = useCallback(() => {
    setAwaitingViewMode('cancel');
  }, []);

  const handleKeepOrder = useCallback(() => {
    setAwaitingViewMode('details');
  }, []);

  const handleCloseRefundPass = useCallback(() => {
    setIsRefundPassDismissed(true);
    setIsRefundSessionActive(false);
    setAwaitingViewMode('details');
  }, []);

  const activateRefundWindow = useCallback(
    async (targetOrderId: string) => {
      const payload = buildCancelReasonPayload(cancelReason, cancelNotes);
      const res = await initiateCustomerRefund(targetOrderId, payload);
      const initialSeconds = (res.durationMinutes || 5) * 60;
      startRefundLocalWindow(initialSeconds);
      setIsRefundPassDismissed(false);
      setIsRefundSessionActive(true);
      setAwaitingViewMode('refund_pass');
      await queryClient.invalidateQueries({ queryKey: customerQueryKeys.orders() });
      await refetch();
    },
    [
      cancelReason,
      cancelNotes,
      initiateCustomerRefund,
      startRefundLocalWindow,
      queryClient,
      refetch,
    ]
  );

  const handleCancelAwaitingOrder = useCallback(async () => {
    if (isCancellingOrder || !orderId) return;
    setIsCancellingOrder(true);
    try {
      const payload = buildCancelReasonPayload(cancelReason, cancelNotes);
      await cancelCustomerOrder(orderId, payload);
      await queryClient.invalidateQueries({ queryKey: customerQueryKeys.orders() });
      await refetch();
      setAwaitingViewMode('details');
    } catch (err: any) {
      showToast(err?.message || 'Failed to cancel order.');
    } finally {
      setIsCancellingOrder(false);
    }
  }, [
    isCancellingOrder,
    orderId,
    cancelReason,
    cancelNotes,
    cancelCustomerOrder,
    queryClient,
    refetch,
    showToast,
  ]);

  const handleInitiateRefund = useCallback(async () => {
    if (isInitiatingRefund || !orderId) return;
    setIsInitiatingRefund(true);
    try {
      await activateRefundWindow(orderId);
    } catch (err: any) {
      setIsRefundSessionActive(false);
      showToast(err?.message || 'Failed to start refund. Please try again.');
    } finally {
      setIsInitiatingRefund(false);
    }
  }, [isInitiatingRefund, orderId, activateRefundWindow, showToast]);

  const handleRefreshRefundWindow = useCallback(async () => {
    if (isRefreshingRefund || !orderId) return;
    setIsRefreshingRefund(true);
    try {
      await activateRefundWindow(orderId);
    } catch (err: any) {
      showToast(err?.message || 'Failed to refresh refund pass. Please try again.');
    } finally {
      setIsRefreshingRefund(false);
    }
  }, [isRefreshingRefund, orderId, activateRefundWindow, showToast]);

  // Handle hardware back on Android: dismiss the pass and return to Order Details or previous screen
  useEffect(() => {
    if (activeScreen !== 'order_details') return;

    const onBackPress = () => {
      if (showSkeleton || showInitialLoadError) {
        goBack();
        return true;
      }
      if (isAwaitingRefundPassView) {
        handleCloseRefundPass();
        return true;
      }
      if (isAwaitingCancelView) {
        setAwaitingViewMode('details');
        return true;
      }
      if (isFocusedPassView) {
        handleCloseFocusedPass();
        return true;
      }
      if (isUnpaidCancelView) {
        handleKeepUnpaidOrder();
        return true;
      }
      if (isUnpaidCancelledView) {
        goBack();
        return true;
      }
      goBack();
      return true;
    };

    const backSubscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backSubscription.remove();
  }, [
    activeScreen,
    showSkeleton,
    showInitialLoadError,
    isAwaitingRefundPassView,
    isAwaitingCancelView,
    isFocusedPassView,
    handleCloseFocusedPass,
    isUnpaidCancelView,
    handleKeepUnpaidOrder,
    isUnpaidCancelledView,
    navigateTo,
    goBack,
  ]);

  const handlePullRefresh = useCallback(async () => {
    setIsPullRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsPullRefreshing(false);
    }
  }, [refetch]);

  const activateClaimWindow = useCallback(
    async (targetOrderId: string) => {
      const claimRes = await claimCustomerOrder(targetOrderId);
      const initialSeconds = (claimRes.durationMinutes || 5) * 60;
      startLocalWindow(initialSeconds);
      setIsPassDismissed(false);
      setIsClaimSessionActive(true);
      await queryClient.invalidateQueries({ queryKey: customerQueryKeys.orders() });
      await refetch();
    },
    [claimCustomerOrder, startLocalWindow, queryClient, refetch]
  );

  const handleInitiateClaim = useCallback(async () => {
    if (!claimConfirmed) {
      showToast('Please check the confirmation box before starting your claim.');
      return;
    }
    if (isInitiatingClaim || isClaimLocked || !orderId) return;

    setIsClaimLocked(true);
    setIsInitiatingClaim(true);
    try {
      await activateClaimWindow(orderId);
    } catch (err: any) {
      setIsClaimSessionActive(false);
      setIsClaimLocked(false);
      showToast(err?.message || 'Failed to start claim. Please try again.');
    } finally {
      setIsInitiatingClaim(false);
    }
  }, [claimConfirmed, isInitiatingClaim, isClaimLocked, orderId, activateClaimWindow, showToast]);

  const handleRefreshRelease = useCallback(async () => {
    if (isRefreshingRelease || !orderId) return;
    setIsRefreshingRelease(true);
    try {
      await activateClaimWindow(orderId);
    } catch (err: any) {
      showToast(err?.message || 'Failed to refresh pickup pass. Please try again.');
    } finally {
      setIsRefreshingRelease(false);
    }
  }, [isRefreshingRelease, orderId, activateClaimWindow, showToast]);

  const handleReturnHomeFromPass = useCallback(() => {
    handleCloseFocusedPass();
    navigateTo('home');
  }, [handleCloseFocusedPass, navigateTo]);

  const handleCopyTracking = useCallback(async () => {
    if (!trackingNumber || trackingNumber === '—') return;
    try {
      await Clipboard.setStringAsync(trackingNumber);
      showToast(`Copied Tracking Number (${trackingNumber}) to clipboard!`);
    } catch {
      showToast('Failed to copy tracking number.');
    }
  }, [trackingNumber, showToast]);

  const subViewKey =
    status === 'REFUNDED'
      ? 'refunded'
      : isAwaitingRefundPassView
        ? 'refund_pass'
        : isAwaitingCancelView
          ? 'awaiting_cancel'
          : isFocusedPassView
            ? 'claim_pass'
            : isUnpaidCancelView
              ? 'unpaid_cancel'
              : isUnpaidCancelledView
                ? 'unpaid_cancelled'
                : isCancelledRefundPendingView
                  ? 'refund_pending'
                  : 'details';

  const prevSubViewRef = useRef(subViewKey);
  const subViewDirection: SlideDirection =
    subViewKey === 'details' && prevSubViewRef.current !== 'details'
      ? 'backward'
      : 'forward';
  prevSubViewRef.current = subViewKey;

  // Main Curved Transition Sheet
  return (
    <View className="flex-1 bg-[#2563eb]">
      <StatusBar style="light" />

      {/* Top Header */}
      {showSkeleton || showInitialLoadError ? (
        <AppHeader
          title={SCREEN_TITLES.orderDetails}
          showBackButton
          centerTitle
          onBack={goBack}
        />
      ) : isFocusedPassView || isAwaitingRefundPassView ? (
        <View
          style={{
            backgroundColor: '#2563EB',
            paddingTop: 36,
            paddingHorizontal: 20,
            paddingBottom: 24,
          }}
        >
          <View className="flex-row items-center justify-between relative min-h-[40px]">
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={
                isAwaitingRefundPassView ? handleCloseRefundPass : handleCloseFocusedPass
              }
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10,
              }}
              accessibilityLabel="Back"
            >
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M15 18L9 12L15 6"
                  stroke="#FFFFFF"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>

            <View className="absolute inset-0 items-center justify-center">
              <Text className="text-[18px] font-bold text-white text-center">
                {isAwaitingRefundPassView
                  ? SCREEN_TITLES.readyForRefund
                  : SCREEN_TITLES.readyToClaim}
              </Text>
              <Text className="text-[12px] font-normal text-[#DBEAFE] text-center mt-0.5">
                {isAwaitingRefundPassView
                  ? SCREEN_TITLES.refundPassSubtitle
                  : SCREEN_TITLES.pickupPassSubtitle}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigateTo('faq')}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10,
              }}
              accessibilityLabel="Help"
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3m.08 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"
                  stroke="#ffffff"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
          </View>
        </View>
      ) : status === 'REFUNDED' ? (
        <AppHeader
          title={SCREEN_TITLES.orderRefunded}
          subtitle={SCREEN_TITLES.refundCompleted}
          showBackButton
          centerTitle
          onBack={goBack}
        />
      ) : isAwaitingCancelView ? (
        <AppHeader
          title={SCREEN_TITLES.cancelOrder}
          subtitle={ticketCode || orderId}
          showBackButton
          centerTitle
          onBack={handleKeepOrder}
        />
      ) : isUnpaidCancelView ? (
        <AppHeader
          title={SCREEN_TITLES.cancelOrder}
          subtitle={trackingNumber}
          showBackButton
          centerTitle
          onBack={handleKeepUnpaidOrder}
        />
      ) : isUnpaidCancelledView ? (
        <AppHeader
          title={SCREEN_TITLES.orderCancelled}
          subtitle={SCREEN_TITLES.noRefundRequired}
          showBackButton
          centerTitle
          onBack={goBack}
        />
      ) : isCancelledRefundPendingView ? (
        <AppHeader
          title={SCREEN_TITLES.orderCancelled}
          subtitle={SCREEN_TITLES.readyForRefund}
          showBackButton
          centerTitle
          onBack={goBack}
        />
      ) : (
        <AppHeader
          title={SCREEN_TITLES.orderDetails}
          subtitle={headerSubtitle}
          showBackButton
          centerTitle
          onBack={goBack}
        />
      )}

      {/* Main Curved Transition Sheet */}
      <View className="flex-1 bg-[#f1f5f9] rounded-t-[24px] pt-4 overflow-hidden">
        {showSkeleton ? (
          <OrderDetailsScreenSkeleton />
        ) : showInitialLoadError ? (
          <View className="flex-1 px-4 justify-center pb-12">
            <View
              className="bg-white border border-[#edf2f7] rounded-[20px] p-6 items-center"
              style={CARD_SHADOW}
            >
              <Text className="text-[16px] font-bold text-[#0f172a] text-center">
                Unable to load order details
              </Text>
              <Text className="text-[13px] text-[#64748b] text-center mt-1.5 leading-[19px]">
                Please check your internet connection and try again.
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  void refetch();
                }}
                className="mt-5 w-full h-[46px] rounded-[12px] bg-[#215cd4] items-center justify-center"
              >
                <Text className="text-white font-bold text-[14px]">Try Again</Text>
              </TouchableOpacity>
              <View className="mt-2">
                <ReturnHomeLink onPress={() => navigateTo('home')} />
              </View>
            </View>
          </View>
        ) : (
        <StepTransition
          stepKey={subViewKey}
          direction={subViewDirection}
          style={{ flex: 1 }}
          contentStyle={{ flex: 1 }}
        >
        {status === 'REFUNDED' ? (
          <OrderRefundedView
            productName={productName}
            price={orderDetail?.refundAmount ?? amountReceived ?? price}
            orderPrice={price}
            paidAmount={amountReceived ?? price}
            ticketCode={ticketCode}
            orderId={orderId}
            cancellationReason={orderDetail?.refundReason || orderDetail?.cancelReason || cancelReason}
            hubName={HUB_INFO.name}
            hubAddress={HUB_INFO.address}
            statusTimeline={statusTimeline}
            isPullRefreshing={isPullRefreshing}
            onRefresh={handlePullRefresh}
            onReturnHome={() => navigateTo('home')}
          />
        ) : isCancelledRefundPendingView ? (
          <OrderRefundPendingView
            productName={productName}
            price={price}
            paidAmount={amountReceived ?? price}
            refundAmount={orderDetail?.refundAmount ?? amountReceived ?? price}
            ticketCode={ticketCode}
            orderId={orderId}
            cancellationReason={orderDetail?.refundReason || orderDetail?.cancelReason || cancelReason}
            hubName={HUB_INFO.name}
            hubAddress={HUB_INFO.address}
            hubOpen={hubOpen}
            statusTimeline={statusTimeline}
            cancelledAt={orderDetail?.cancelledAt}
            isPullRefreshing={isPullRefreshing}
            isConfirmed={refundPendingConfirmed}
            onConfirmedChange={setRefundPendingConfirmed}
            isLoading={isInitiatingRefund}
            onRefresh={handlePullRefresh}
            onInitiateRefund={handleInitiateRefund}
            onReturnHome={() => navigateTo('home')}
          />
        ) : isAwaitingRefundPassView ? (
          <RefundPassView
            ticketCode={ticketCode}
            orderId={orderId}
            hasOrderDetail={Boolean(orderDetail)}
            productName={productName}
            refundAmount={orderDetail?.refundAmount ?? amountReceived ?? price}
            qrIdentifier={qrIdentifier}
            timeFormatted={refundTimeFormatted}
            isRefunded={Boolean(orderDetail?.isRefunded)}
            isRefundExpired={isRefundExpired}
            isExpiringSoon={isRefundExpiringSoon}
            isRefreshingRefund={isRefreshingRefund}
            isPullRefreshing={isPullRefreshing}
            passFadeAnim={refundPassFadeAnim}
            passSlideAnim={refundPassSlideAnim}
            onRefresh={handlePullRefresh}
            onRefreshRefund={handleRefreshRefundWindow}
            onReturnHome={() => {
              handleCloseRefundPass();
              navigateTo('home');
            }}
          />
        ) : isAwaitingCancelView ? (
          <CancelOrderView
            productName={productName}
            hubName={HUB_INFO.name}
            refundableAmount={orderDetail?.refundAmount ?? amountReceived ?? price}
            selectedReason={cancelReason}
            onSelectReason={setCancelReason}
            additionalNotes={cancelNotes}
            onChangeNotes={setCancelNotes}
            isConfirmed={cancelConfirmed}
            onConfirmedChange={setCancelConfirmed}
            onInitiateRefund={handleCancelAwaitingOrder}
            onKeepOrder={handleKeepOrder}
            isLoading={isCancellingOrder}
            slideAnim={cancelSlideAnim}
            fadeAnim={cancelFadeAnim}
          />
        ) : isFocusedPassView ? (
          <ClaimPassView
            ticketCode={ticketCode}
            orderId={orderId}
            hasOrderDetail={Boolean(orderDetail)}
            productName={productName}
            change={change}
            qrIdentifier={qrIdentifier}
            timeFormatted={timeFormatted}
            isClaimed={isClaimed}
            isReleaseExpired={isReleaseExpired}
            isExpiringSoon={isExpiringSoon}
            isRefreshingRelease={isRefreshingRelease}
            isPullRefreshing={isPullRefreshing}
            passFadeAnim={passFadeAnim}
            passSlideAnim={passSlideAnim}
            onRefresh={handlePullRefresh}
            onRefreshRelease={handleRefreshRelease}
            onReturnHome={handleReturnHomeFromPass}
          />
        ) : isUnpaidCancelView ? (
          <Animated.View
            className="flex-1"
            style={{
              opacity: unpaidFadeAnim,
              transform: [{ translateX: unpaidSlideAnim }],
            }}
          >
            <UnpaidCancelOrderView
              productName={productName}
              selectedReason={unpaidCancelReason}
              notes={cancelNotes}
              onSelectReason={setUnpaidCancelReason}
              onChangeNotes={setCancelNotes}
              onConfirmCancel={handleConfirmUnpaidCancel}
              onKeepOrder={handleKeepUnpaidOrder}
              isLoading={isCancellingOrder}
            />
          </Animated.View>
        ) : isUnpaidCancelledView ? (
          <Animated.View
            className="flex-1"
            style={{
              opacity: unpaidFadeAnim,
              transform: [{ translateX: unpaidSlideAnim }],
            }}
          >
            <OrderCancelledView
              trackingNumber={trackingNumber}
              productName={productName}
              price={price}
              reason={orderDetail?.cancelReason || unpaidCancelReason}
              hubOpen={hubOpen}
              statusTimeline={statusTimeline}
              cancelledTimeFallback={cancelledTimeFallback}
              onCopyTracking={handleCopyTracking}
              onReturnHome={() => navigateTo('home')}
            />
          </Animated.View>
        ) : (
          <Animated.View
            className="flex-1"
            style={{
              opacity: unpaidFadeAnim,
              transform: [{ translateX: unpaidSlideAnim }],
            }}
          >
            <ScrollView
            className="flex-1 px-4"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 40 }}
            refreshControl={
              <RefreshControl
                refreshing={isPullRefreshing}
                onRefresh={handlePullRefresh}
                tintColor="#2563eb"
                colors={['#2563eb']}
              />
            }
          >
            {/* Section 1: Order Overview Card */}
            <OrderOverviewCard
              productName={productName}
              price={price}
              amountReceived={amountReceived}
              recipientName={recipientName}
              trackingNumber={trackingNumber}
              status={status}
              change={change}
              onCopyTracking={handleCopyTracking}
            />

            {/* Section 2: Hub Location Card */}
            <OrderHubCard hubOpen={hubOpen} />

            {/* Section 3: Tracking Progress Card */}
            <OrderTimelineStepper
              status={status}
              statusTimeline={statusTimeline}
              isPrepaid={isPrepaid}
              change={change}
              onViewQr={() => navigateTo('qr_screen')}
              onOpenPod={openPodModal}
              onCancelOrder={status === 'PAYMENT_REQUIRED' ? handleOpenUnpaidCancel : undefined}
            />

            {/* Section 4: Confirmation & Dynamic Actions by Status */}
            <View className="pt-2 gap-4">
              {status === 'PAYMENT_REQUIRED' && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => navigateTo('qr_screen')}
                  className="w-full h-[48px] rounded-[12px] bg-[#215cd4] flex-row items-center justify-center gap-2"
                  style={{
                    shadowColor: '#215cd4',
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.35,
                    shadowRadius: 20,
                    elevation: 4,
                  }}
                >
                  <Text className="text-white font-bold text-[14px] tracking-[0.35px]">
                    {isPrepaid
                      ? ACTION_LABELS.showVerificationQr
                      : ACTION_LABELS.showPaymentQr}
                  </Text>
                  <QrCodeIcon size={18} color="#ffffff" />
                </TouchableOpacity>
              )}

              {status === 'READY_TO_CLAIM' &&
                (hubOpen ? (
                  <View className="gap-3">
                    {orderDetail?.claimInitiatedAt && remainingSecs === 0 && (
                      <View className="bg-amber-50 py-2 px-3 rounded-xl border border-amber-200">
                        <Text className="text-[11px] text-amber-700 font-semibold text-center">
                          Previous pickup pass expired. Tap Start Claim when you are at the hub counter.
                        </Text>
                      </View>
                    )}

                    <ConfirmationSubmitSection
                      title="I confirm that I want to claim this parcel"
                      subtitle="Only start claim when you're physically at the hub counter."
                      buttonLabel={ACTION_LABELS.startClaim}
                      errorMessage="Please check the confirmation box before starting your claim."
                      isChecked={claimConfirmed}
                      onCheckedChange={setClaimConfirmed}
                      onSubmit={handleInitiateClaim}
                      isLoading={isInitiatingClaim}
                      themeColor="#215cd4"
                    />
                  </View>
                ) : (
                  <View className="gap-2">
                    <Text className="text-[12px] font-normal text-[#64748b] text-center">
                      Only start claim when you're physically at the hub counter.
                    </Text>
                    <View className="w-full h-[48px] rounded-[12px] bg-[#94a3b8] opacity-75 items-center justify-center">
                      <Text className="text-white font-semibold text-[14px]">
                        Cannot start claim while the hub is closed
                      </Text>
                    </View>
                  </View>
                ))}

              {status === 'AWAITING_PARCEL' && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleOpenCancelOrder}
                  className="w-full h-[48px] rounded-[12px] bg-[#fef2f2] border border-[#fecaca] items-center justify-center"
                >
                  <Text className="text-[#dc2626] font-bold text-[14px]">
                    {ACTION_LABELS.cancelOrder}
                  </Text>
                </TouchableOpacity>
              )}

              <ReturnHomeLink onPress={() => navigateTo('home')} />
            </View>
          </ScrollView>
          </Animated.View>
        )}
        </StepTransition>
        )}
      </View>

      {/* Full-Screen Loading Overlay for Claim / Refund Initiation & Refresh */}
      {(isInitiatingClaim || isRefreshingRelease || isInitiatingRefund || isRefreshingRefund) && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            zIndex: 9999,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 24,
              alignItems: 'center',
              marginHorizontal: 32,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 12,
              elevation: 5,
              width: 260,
            }}
          >
            <ActivityIndicator size="large" color="#2563eb" />
            <Text
              style={{
                fontSize: 16,
                fontWeight: '700',
                color: '#1e293b',
                marginTop: 16,
                textAlign: 'center',
              }}
            >
              {isRefreshingRefund
                ? 'Refreshing Refund Pass...'
                : isInitiatingRefund
                ? 'Preparing Refund Pass...'
                : isRefreshingRelease
                ? 'Refreshing Pickup Pass...'
                : 'Preparing Pickup Pass...'}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: '500',
                color: '#64748b',
                marginTop: 6,
                textAlign: 'center',
              }}
            >
              {isInitiatingRefund || isRefreshingRefund
                ? 'Activating 5-minute refund timer...'
                : 'Activating 5-minute pickup timer...'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

export default OrderDetailsScreen;
