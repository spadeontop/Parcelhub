import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  BackHandler,
  Platform,
  RefreshControl,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, Path } from 'react-native-svg';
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
import { CARD_SHADOW } from '../common/cardStyles';
import { MOTION_EASING } from '../common/motion';
import { ReturnHomeLink } from '../orders/OrderDetailPrimitives';
import { QrCodeFrame } from '../orders/QrCodeFrame';
import {
  ACTION_LABELS,
  PASS_COPY,
  SCREEN_TITLES,
} from '../../constants/terminology';

const AnimatedCheckPath = Animated.createAnimatedComponent(Path);
const feedbackEase = Easing.bezier(0.25, 0.1, 0.25, 1);
const saveButtonStyles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 21,
  },
});

function QrSaveButton({ saving, saved, onPress }: {
  saving: boolean;
  saved: boolean;
  onPress: () => void;
}) {
  const idle = !saving && !saved;
  const pressed = useSharedValue(false);
  const spin = useSharedValue(0);
  const checkOffset = useSharedValue(22);

  useEffect(() => {
    spin.set(saving ? withRepeat(withTiming(360, { duration: 700, easing: Easing.linear }), -1) : 0);
    return () => cancelAnimation(spin);
  }, [saving, spin]);

  useEffect(() => {
    checkOffset.set(saved
      ? withDelay(100, withTiming(0, { duration: 360, easing: MOTION_EASING.standard }))
      : 22);
    return () => cancelAnimation(checkOffset);
  }, [saved, checkOffset]);

  const buttonStyle = useAnimatedStyle(() => ({
    backgroundColor: withTiming(saved ? '#16a34a' : saving ? '#18181b' : '#ffffff', {
      duration: 320, easing: MOTION_EASING.standard,
    }),
    transform: [{
      scale: withTiming(idle && pressed.get() ? 0.98 : 1, {
        duration: 140, easing: MOTION_EASING.standard,
      }),
    }],
  }));
  const idleStyle = useAnimatedStyle(() => ({
    opacity: withTiming(idle ? 1 : 0, { duration: 220, easing: feedbackEase }),
    transform: [{ translateY: withTiming(idle ? 0 : -10, { duration: 280, easing: MOTION_EASING.standard }) }],
  }));
  const loadingStyle = useAnimatedStyle(() => ({
    opacity: withTiming(saving ? 1 : 0, { duration: 220, easing: feedbackEase }),
    transform: [{ translateY: withTiming(saving ? 0 : 10, { duration: 280, easing: MOTION_EASING.standard }) }],
  }));
  const successStyle = useAnimatedStyle(() => ({
    opacity: withTiming(saved ? 1 : 0, { duration: 220, easing: feedbackEase }),
    transform: [{ scale: withTiming(saved ? 1 : 0.9, { duration: 280, easing: MOTION_EASING.standard }) }],
  }));
  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: spin.get() + 'deg' }] }));
  const checkProps = useAnimatedProps(() => ({ strokeDashoffset: checkOffset.get() }));

  return (
    <TouchableOpacity
      activeOpacity={1}
      accessibilityRole="button"
      accessibilityLabel={saved ? PASS_COPY.savedToGallery : saving ? PASS_COPY.savingToGallery : ACTION_LABELS.savePassToGallery}
      accessibilityState={{ busy: saving, disabled: !idle }}
      accessibilityLiveRegion="polite"
      onPress={onPress}
      onPressIn={() => pressed.set(true)}
      onPressOut={() => pressed.set(false)}
      disabled={!idle}
      className="w-full"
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
        className="overflow-hidden rounded-xl border border-[#215cd426] px-[21px] py-[15px]"
        style={buttonStyle}
      >
        <Text className="text-center text-sm font-semibold leading-5 opacity-0">
          {ACTION_LABELS.savePassToGallery}
        </Text>
        <Animated.View pointerEvents="none" style={[saveButtonStyles.layer, idleStyle]}>
          <DownloadIcon size={16} color="#215cd4" strokeWidth={1.33} />
          <Text className="shrink text-center text-sm font-semibold leading-5 text-[#1e1e1e]">
            {ACTION_LABELS.savePassToGallery}
          </Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[saveButtonStyles.layer, loadingStyle]}>
          <Animated.View style={spinStyle}>
            <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
              <Circle cx={9} cy={9} r={8} stroke="#ffffff40" strokeWidth={2} />
              <Path d="M3.34 3.34a8 8 0 0 1 11.32 0" stroke="#ffffff" strokeWidth={2} />
            </Svg>
          </Animated.View>
          <Text className="text-center text-[14.5px] font-semibold leading-5 text-white">
            {PASS_COPY.savingToGallery}
          </Text>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[saveButtonStyles.layer, successStyle]}>
          <Svg width={18} height={18} viewBox="0 0 20 20" fill="none">
            <AnimatedCheckPath
              animatedProps={checkProps}
              d="M4.5 10.5L8.2 14.2L15.8 6.5"
              stroke="#ffffff"
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={22}
            />
          </Svg>
          <Text className="text-center text-[14.5px] font-semibold leading-5 text-white">
            {PASS_COPY.savedToGallery}
          </Text>
        </Animated.View>
      </Animated.View>
    </TouchableOpacity>
  );
}

export const QrScreen: React.FC = () => {
  const { authToken } = useAuthSession();
  const {
    selectedOrderId,
    selectedOrderTicketCode,
    selectedOrderIsPrepaid,
    navigateTo,
    goBack,
  } = useNavigationUi();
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
  const qrSvgRef = useRef<Svg | null>(null);
  const setQrSvgRef = useCallback((svg: Svg | null) => {
    qrSvgRef.current = svg;
  }, []);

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

  const handleSavePhoto = async () => {
    if (saveInProgress.current || passSaved) return;

    if (Platform.OS === 'web') {
      setSaveError(PASS_COPY.galleryUnavailable);
      return;
    }

    if (!qrSvgRef.current || typeof qrSvgRef.current.toDataURL !== 'function') {
      setSaveError(PASS_COPY.qrStillPreparing);
      return;
    }

    saveInProgress.current = true;
    setIsSavingPass(true);
    setSaveError(null);
    try {
      const permission = await MediaLibrary.requestPermissionsAsync();
      if (!permission.granted) {
        setSaveError(PASS_COPY.galleryPermissionDenied);
        return;
      }

      const qrSvg = qrSvgRef.current;
      if (!qrSvg) {
        setSaveError(PASS_COPY.qrStillPreparing);
        return;
      }

      const base64Data = await new Promise<string>((resolve) => qrSvg.toDataURL(resolve));
      const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '').trim();
      if (!cleanBase64) throw new Error('QR image export returned no data');
      const filename = `${FileSystem.cacheDirectory}parcelhub_pass_${ticketCode || 'qr'}.png`;
      await FileSystem.writeAsStringAsync(filename, cleanBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      await MediaLibrary.Asset.create(filename);
      setSavedQrValue(qrValue);
    } catch {
      setSaveError(PASS_COPY.gallerySaveFailed);
    } finally {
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
              {currentStatus === 'PAYMENT_REQUIRED'
                ? isPrepaid
                  ? SCREEN_TITLES.verificationPass
                  : SCREEN_TITLES.paymentPass
                : SCREEN_TITLES.orderQrPass}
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
              getRef={setQrSvgRef}
            />

            {/* Explanatory Instructions */}
            <Text className="text-[12.5px] font-normal text-[#64748b] text-center leading-[18px] max-w-[260px]">
              {PASS_COPY.showAtCounter}
            </Text>
          </View>

          {/* Footer - Action Button Group */}
          <View style={{ marginTop: 24, gap: 12, width: '100%', alignItems: 'center' }}>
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

            {/* Return to Home Navigation Link */}
            <ReturnHomeLink onPress={() => navigateTo('home')} />
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

export default QrScreen;
