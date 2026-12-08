import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  BackHandler,
  Platform,
  RefreshControl,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as MediaLibrary from 'expo-media-library';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, Path } from 'react-native-svg';
import { releaseCapture, type ViewShotRef } from 'react-native-view-shot';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useAuthSession } from '../../context/AuthSessionContext';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useNotifications } from '../../context/NotificationsContext';
import { useToast } from '../../context/ToastContext';
import { useCustomerOrders } from '../../hooks/useCustomerOrders';
import {
  QR_FALLBACK_POLL_INTERVAL_MS,
  useQrOrderUpdateListener,
} from '../../hooks/useQrOrderUpdateListener';
import { useCustomerOrderDetailQuery } from '../../query/useCustomerQueries';
import { ArrowLeftIcon, DownloadIcon } from '../common/Icons';
import { PasswordEyeToggle } from '../common/PasswordEyeToggle';
import { CARD_SHADOW } from '../common/cardStyles';
import { MOTION_EASING } from '../common/motion';
import {
  OrderAmountRow,
  OrderSectionCard,
  ReturnHomeLink,
} from '../orders/OrderDetailPrimitives';
import { QrCodeFrame } from '../orders/QrCodeFrame';
import { QrPassGalleryImage } from '../orders/QrPassGalleryImage';
import { formatPeso } from '../../utils/currency';
import {
  ACTION_LABELS,
  FIELD_LABELS,
  ORDER_FALLBACKS,
  PASS_COPY,
  SCREEN_TITLES,
  SECTION_TITLES,
} from '../../constants/terminology';

const AnimatedCheckPath = Animated.createAnimatedComponent(Path);
const feedbackEase = Easing.bezier(0.25, 0.1, 0.25, 1);
const MIN_SAVE_LOADING_MS = 650;

function QrSaveButton({ saving, saved, onPress }: {
  saving: boolean;
  saved: boolean;
  onPress: () => void;
}) {
  const idle = !saving && !saved;
  const [availableWidth, setAvailableWidth] = useState(0);
  const collapse = useSharedValue(0);
  const spin = useSharedValue(0);
  const checkOffset = useSharedValue(24);

  useEffect(() => {
    collapse.set(withTiming(idle ? 0 : 1, { duration: 350, easing: MOTION_EASING.standard }));
  }, [collapse, idle]);

  useEffect(() => {
    spin.set(saving ? withRepeat(withTiming(360, { duration: 700, easing: Easing.linear }), -1) : 0);
    return () => cancelAnimation(spin);
  }, [saving, spin]);

  useEffect(() => {
    checkOffset.set(saved
      ? withDelay(80, withTiming(0, { duration: 350, easing: feedbackEase }))
      : 24);
    return () => cancelAnimation(checkOffset);
  }, [saved, checkOffset]);

  const buttonStyle = useAnimatedStyle(() => {
    const progress = collapse.get();
    return {
      width: availableWidth > 0 ? availableWidth + (48 - availableWidth) * progress : '100%',
      height: 52 - 4 * progress,
      borderRadius: 12 + 12 * progress,
      borderColor: withTiming(saved ? '#215cd400' : '#215cd426', { duration: 300, easing: feedbackEase }),
      backgroundColor: withTiming(saved ? '#16a34a' : '#ffffff', {
        duration: 300, easing: feedbackEase,
      }),
    };
  });
  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: spin.get() + 'deg' }] }));
  const checkProps = useAnimatedProps(() => ({ strokeDashoffset: checkOffset.get() }));

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={saved ? PASS_COPY.savedToGallery : saving ? PASS_COPY.savingToGallery : ACTION_LABELS.savePassToGallery}
      accessibilityState={{ busy: saving, disabled: !idle }}
      accessibilityLiveRegion="polite"
      onPress={onPress}
      onLayout={(event) => setAvailableWidth(event.nativeEvent.layout.width)}
      disabled={!idle}
      className="min-h-[52px] w-full items-center justify-center"
      style={idle ? {
        shadowColor: '#215cd4',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
      } : undefined}
    >
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="flex-row items-center justify-center gap-2.5 overflow-hidden border"
        style={buttonStyle}
      >
        {saved ? (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <AnimatedCheckPath
              animatedProps={checkProps}
              d="M5 13l4 4L19 7"
              stroke="#ffffff"
              strokeWidth={2.3}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={24}
            />
          </Svg>
        ) : saving ? (
          <Animated.View style={spinStyle}>
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
              <Circle cx={10} cy={10} r={9} stroke="#215cd426" strokeWidth={2} />
              <Path d="M3.64 3.64a9 9 0 0 1 12.72 0" stroke="#215cd4" strokeWidth={2} />
            </Svg>
          </Animated.View>
        ) : (
          <>
            <DownloadIcon size={16} color="#215cd4" strokeWidth={1.33} />
            <Text className="shrink text-center text-sm font-semibold leading-5 text-[#1e1e1e]">
              {ACTION_LABELS.savePassToGallery}
            </Text>
          </>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

export const QrScreen: React.FC = () => {
  const { authToken } = useAuthSession();
  const {
    previousScreen,
    selectedOrderId,
    selectedOrderTicketCode,
    selectedOrderIsPrepaid,
    navigateTo,
    goBack,
  } = useNavigationUi();
  const shouldReturnToPrevious =
    previousScreen !== null &&
    previousScreen !== 'home' &&
    previousScreen !== 'payment_verification';
  const { showToast } = useToast();
  const { isRealtimeSubscribed } = useNotifications();
  const { orders } = useCustomerOrders();
  const {
    data: orderDetail,
    isPlaceholderData,
    refetch,
  } = useCustomerOrderDetailQuery(authToken, selectedOrderId, {
    refetchInterval: isRealtimeSubscribed ? false : QR_FALLBACK_POLL_INTERVAL_MS,
  });
  const [isSavingPass, setIsSavingPass] = useState(false);
  const [savedQrValue, setSavedQrValue] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const saveInProgress = useRef(false);
  const [isPullRefreshing, setIsPullRefreshing] = useState(false);
  const [isProductVisible, setIsProductVisible] = useState(false);
  const galleryImageRef = useRef<ViewShotRef | null>(null);

  // Handle hardware back on Android: return to previous screen
  useEffect(() => {
    const onBackPress = () => {
      goBack();
      return true;
    };
    const backSubscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backSubscription.remove();
  }, [goBack]);

  const cachedSummary = orders.find(
    (o) => o.id === selectedOrderId || o.ticketCode === selectedOrderId
  );

  const handlePullRefresh = useCallback(async () => {
    setIsPullRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsPullRefreshing(false);
    }
  }, [refetch]);

  const ticketCode =
    selectedOrderTicketCode || orderDetail?.ticketCode || cachedSummary?.ticketCode;
  const orderId = orderDetail?.id || cachedSummary?.id || selectedOrderId || '';
  const currentStatus =
    (!isPlaceholderData ? orderDetail?.status : undefined) ||
    (cachedSummary?.status && cachedSummary.status !== 'PENDING_INITIALIZATION'
      ? cachedSummary.status
      : undefined);
  const resolvedPrice = orderDetail?.price ?? cachedSummary?.price;
  const isPrepaid =
    resolvedPrice !== undefined ? resolvedPrice === 0 : selectedOrderIsPrepaid;

  const { isOrderUpdated } = useQrOrderUpdateListener({
    orderId,
    ticketCode,
    selectedOrderId,
    selectedOrderTicketCode,
    currentStatus,
    refetchOrderDetail: refetch,
  });

  // Encode ticketCode if present (e.g. 941-53N), falling back to UUID order.id
  const qrValue = ticketCode || orderId || 'PARCELHUB-DEMO';
  // If ticketCode isn't loaded yet, show '...' rather than flashing the raw UUID
  const passSaved = savedQrValue === qrValue;
  const displayTicket = ticketCode || (orderDetail ? orderId : '...');
  const passTitle = currentStatus === 'PAYMENT_REQUIRED'
    ? isPrepaid ? SCREEN_TITLES.verificationPass : SCREEN_TITLES.paymentPass
    : SCREEN_TITLES.orderQrPass;
  const isPickupPass = currentStatus === 'READY_TO_CLAIM';
  const galleryOrder = orderDetail ?? cachedSummary;

  const handleSavePhoto = async () => {
    if (saveInProgress.current || passSaved) return;

    if (Platform.OS === 'web') {
      setSaveError(PASS_COPY.galleryUnavailable);
      return;
    }

    const galleryImage = galleryImageRef.current;
    if (!galleryImage) {
      setSaveError(PASS_COPY.qrStillPreparing);
      return;
    }

    saveInProgress.current = true;
    const savingStartedAt = Date.now();
    setIsSavingPass(true);
    setSaveError(null);
    let imageUri: string | undefined;
    try {
      const permission = await MediaLibrary.requestPermissionsAsync();
      if (!permission.granted) {
        setSaveError(PASS_COPY.galleryPermissionDenied);
        return;
      }

      if (galleryImageRef.current !== galleryImage) {
        setSaveError(PASS_COPY.qrStillPreparing);
        return;
      }

      imageUri = await galleryImage.capture();
      await MediaLibrary.Asset.create(imageUri);
      const remainingLoadingTime = MIN_SAVE_LOADING_MS - (Date.now() - savingStartedAt);
      if (remainingLoadingTime > 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, remainingLoadingTime));
      }
      setSavedQrValue(qrValue);
    } catch {
      setSaveError(PASS_COPY.gallerySaveFailed);
    } finally {
      if (imageUri) releaseCapture(imageUri);
      saveInProgress.current = false;
      setIsSavingPass(false);
    }
  };

  const handleCopyTicket = async () => {
    if (!displayTicket || displayTicket === '---') return;
    try {
      await Clipboard.setStringAsync(displayTicket);
      showToast(`Copied Ticket Code (${displayTicket}) to clipboard!`);
    } catch {
      showToast('Failed to copy ticket code to clipboard.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#215CD4' }} className="flex-1 bg-[#215CD4]">
      {Platform.OS !== 'web' && (orderId || ticketCode) && galleryOrder && !isOrderUpdated && (
        <QrPassGalleryImage
          key={qrValue}
          captureRef={galleryImageRef}
          ticketCode={ticketCode || orderId}
          qrValue={qrValue}
          productName={galleryOrder.productName || ORDER_FALLBACKS.untitledOrder}
          amountLabel={isPickupPass ? FIELD_LABELS.cashChange : FIELD_LABELS.orderTotal}
          amount={isPickupPass ? galleryOrder.change : resolvedPrice}
        />
      )}
      <View className="flex-1 bg-[#215cd4]">
        <StatusBar style="light" />

        {/* Curved Top App Bar / Technical Precision Header */}
        <View
          style={{
            backgroundColor: '#215CD4',
            borderBottomLeftRadius: 32,
            borderBottomRightRadius: 32,
            paddingTop: 40,
            paddingHorizontal: 20,
            paddingBottom: 32,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Header Row */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              position: 'relative',
              width: '100%',
              height: 40,
            }}
          >
            {/* Button - Go Back */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={goBack}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10,
              }}
              accessibilityLabel="Back"
            >
              <ArrowLeftIcon size={20} color="#FFFFFF" />
            </TouchableOpacity>

            {/* Centered Screen Title Header */}
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                style={{
                  fontWeight: '700',
                  fontSize: 20,
                  lineHeight: 28,
                  letterSpacing: -0.5,
                  color: '#FFFFFF',
                  textAlign: 'center',
                }}
              >
                {passTitle}
              </Text>
              <Text
                style={{
                  fontWeight: '500',
                  fontSize: 12,
                  lineHeight: 16,
                  letterSpacing: 0.3,
                  color: 'rgba(219, 234, 254, 0.9)',
                  textAlign: 'center',
                  marginTop: 2,
                }}
              >
                {isOrderUpdated
                  ? PASS_COPY.orderUpdatedRedirecting
                  : PASS_COPY.readyToScan}
              </Text>
            </View>
          </View>
        </View>

        {/* Scrollable Content Container with Top Rounded Corners */}
        <View
          style={{
            flex: 1,
            backgroundColor: '#F1F5F9',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            overflow: 'hidden',
          }}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isPullRefreshing}
                onRefresh={handlePullRefresh}
                tintColor="#215CD4"
              />
            }
            contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32 }}
          >
            {/* Section - Minimalist Verification Pass Card */}
            <View
              className="bg-white border border-[#edf2f7] rounded-[20px] p-5 items-center"
              style={CARD_SHADOW}
            >
              {/* Tappable Ticket Header */}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleCopyTicket}
                className="w-full pb-4 border-b border-[#f1f5f9] items-center"
                accessibilityLabel="Copy Ticket Code"
              >
                <Text className="text-[11px] font-bold text-[#94a3b8] tracking-[0.65px] uppercase">
                  {PASS_COPY.ticketCodeHeader}
                </Text>
                <Text className="font-mono text-[18px] font-bold text-[#0f172a] mt-1 tracking-[0.5px]">
                  {displayTicket}
                </Text>
              </TouchableOpacity>

              {/* Padded Square QR Frame */}
              <QrCodeFrame
                value={qrValue}
                overlayState={isOrderUpdated ? 'completed' : undefined}
              />

              {/* Explanatory Instructions */}
              <Text className="text-[12.5px] font-normal text-[#64748b] text-center leading-[18px] max-w-[260px]">
                {PASS_COPY.showAtCounter}
              </Text>
            </View>

            {/* Minimalist Order Details Card (product hidden by default for privacy) */}
            {galleryOrder && (
              <OrderSectionCard
                title={SECTION_TITLES.orderDetails}
                style={{ marginTop: 14, marginBottom: 0 }}
              >
                <View className="flex-row items-center justify-between gap-3 mt-2.5 pb-4 border-b border-[#f1f5f9]">
                  <Text
                    className="flex-1 text-[15.5px] font-bold text-[#0f172a] leading-[22px] tracking-[-0.25px]"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {isProductVisible
                      ? galleryOrder.productName || ORDER_FALLBACKS.untitledOrder
                      : '••••••••••••'}
                  </Text>
                  <View className="shrink-0">
                    <PasswordEyeToggle
                      isVisible={isProductVisible}
                      onToggle={() => setIsProductVisible((prev) => !prev)}
                      size={18}
                      color="#64748b"
                      accessibilityLabel={
                        isProductVisible ? 'Hide item name' : 'Show item name'
                      }
                    />
                  </View>
                </View>
                <View className="pt-3.5">
                  <OrderAmountRow
                    label={isPickupPass ? FIELD_LABELS.cashChange : FIELD_LABELS.orderTotal}
                    value={formatPeso(
                      isPickupPass ? (galleryOrder.change ?? 0) : (resolvedPrice ?? 0)
                    )}
                    emphasized
                    tone={
                      isPickupPass && (galleryOrder.change ?? 0) <= 0
                        ? 'muted'
                        : 'default'
                    }
                  />
                </View>
              </OrderSectionCard>
            )}

            {/* Footer - Action Button Group */}
            <View style={{ marginTop: 20, gap: 12, width: '100%', alignItems: 'center' }}>
              <QrSaveButton saving={isSavingPass} saved={passSaved} onPress={handleSavePhoto} />
              {saveError && (
                <Text
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  className="text-center text-[13px] font-medium leading-5 text-[#b91c1c]"
                >
                  {saveError}
                </Text>
              )}

              {/* Return to Previous Screen / Home Navigation Link */}
              <ReturnHomeLink
                label={
                  shouldReturnToPrevious
                    ? ACTION_LABELS.back
                    : ACTION_LABELS.returnToHome
                }
                onPress={
                  shouldReturnToPrevious ? goBack : () => navigateTo('home')
                }
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </View>
  );
};

export default QrScreen;
