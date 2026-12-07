import React, { ComponentRef, useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  BackHandler,
  View,
  Animated,
  Dimensions,
} from 'react-native';
import {
  KeyboardAwareScrollView,
  type KeyboardScrollViewInstance,
} from '../common/KeyboardAwareScrollView';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useToast } from '../../context/ToastContext';
import { useAuthSession } from '../../context/AuthSessionContext';
import { useOrderDraft } from '../../context/OrderDraftContext';
import { useSpotlight } from '../../context/SpotlightContext';
import {
  useCustomerOrderActions,
  useCustomerOrders,
} from '../../hooks/useCustomerOrders';
import { compressCustomerScreenshot } from '../../utils/imageCompression';
import { ScreenshotSourceApp } from '../../types/api';
import {
  validateAlphaName,
  validateOrderPrice,
  validateRequiredText,
} from '../../utils/orderValidation';
import { AppHeader } from '../layout/AppHeader';
import { openHelpSheet } from '../modals/helpSheetStore';
import { ConfirmationSubmitSection } from '../common/ConfirmationSubmitSection';
import { CreateOrderStepRow } from '../orders/CreateOrderStepRow';
import {
  CreateOrderReceiptCard,
  ReceiptScanErrorState,
} from '../orders/CreateOrderReceiptCard';
import {
  CreateOrderDetailsCard,
  CreateOrderFieldErrors,
} from '../orders/CreateOrderDetailsCard';
import {
  ACTION_LABELS,
  FIELD_LABELS,
  HUB_INFO,
  SCREEN_TITLES,
  SESSION_EXPIRED_ERROR,
} from '../../constants/terminology';
import {
  measureTargetRef,
  ReceiptScreenshotGuidePreview,
  resetReceiptGuideProvider,
  useCreateOrderTutorialDemo,
  useSpotlightReplay,
  type SpotlightTourEntry,
} from '../onboarding';
import {
  RECEIPT_ERROR_GUIDE_CONFIG,
  ReceiptErrorGuideStepPreview,
} from '../onboarding/ReceiptErrorGuideStepPreview';

const BRAND_BLUE = '#215cd4';
const INITIAL_HEIGHT = Dimensions.get('window').height;

function runHorizontalShake(anim: Animated.Value) {
  anim.setValue(0);
  Animated.sequence([
    Animated.timing(anim, { toValue: -6, duration: 55, useNativeDriver: true }),
    Animated.timing(anim, { toValue: 6, duration: 55, useNativeDriver: true }),
    Animated.timing(anim, { toValue: -5, duration: 55, useNativeDriver: true }),
    Animated.timing(anim, { toValue: 5, duration: 55, useNativeDriver: true }),
    Animated.timing(anim, { toValue: -2, duration: 45, useNativeDriver: true }),
    Animated.timing(anim, { toValue: 0, duration: 45, useNativeDriver: true }),
  ]).start();
}

export const CreateOrderScreen: React.FC = () => {
  const { activeScreen, navigateTo, goBack } = useNavigationUi();
  const { showToast } = useToast();
  const { customer } = useAuthSession();
  const { orderDraft, updateOrderDraft } = useOrderDraft();
  const {
    startFirstTimeTour,
    startTour,
    activePartId,
    activeStepId,
  } = useSpotlight();
  const tutorialDemo = useCreateOrderTutorialDemo(activePartId, activeStepId);
  const { orders, isLoading: isOrdersLoading } = useCustomerOrders();
  const { initializeCustomerOrder, confirmCustomerOrder } = useCustomerOrderActions();

  const scrollViewRef = useRef<KeyboardScrollViewInstance | null>(null);
  const receiptCardRef = useRef<ComponentRef<typeof View>>(null);
  const detailsCardRef = useRef<ComponentRef<typeof View>>(null);
  const isMountedRef = useRef(true);
  const receiptShakeAnim = useRef(new Animated.Value(0)).current;
  const detailsShakeAnim = useRef(new Animated.Value(0)).current;
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastNonZeroAmountRef = useRef<string>('');

  const [isPicking, setIsPicking] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanFailed, setScanFailed] = useState(false);
  const [receiptError, setReceiptError] =
    useState<ReceiptScanErrorState | null>(null);

  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<CreateOrderFieldErrors>({});

  // Subtle red highlight & feedback states (always targeting the needed section only)
  const [receiptHighlight, setReceiptHighlight] = useState(false);
  const [receiptFeedback, setReceiptFeedback] = useState<string | null>(null);
  const [detailsHighlight, setDetailsHighlight] = useState(false);
  const [detailsFeedback, setDetailsFeedback] = useState<string | null>(null);

  const handleBack = useCallback(() => {
    goBack();
  }, [goBack]);

  useEffect(() => {
    if (activeScreen !== 'create_order') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, [activeScreen, handleBack]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const clearTransientFeedback = () => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    setReceiptHighlight(false);
    setReceiptFeedback(null);
    setDetailsHighlight(false);
    setDetailsFeedback(null);
  };

  const scheduleFeedbackReset = () => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      setReceiptHighlight(false);
      setReceiptFeedback(null);
      setDetailsHighlight(false);
      setDetailsFeedback(null);
      feedbackTimerRef.current = null;
    }, 2800);
  };

  const previewSourceUri = orderDraft.previewUri || orderDraft.imageUrl || null;
  const hasPhoto = Boolean(previewSourceUri);
  const isOrderReady = Boolean(orderDraft.orderId);
  const isDetailsActive = isOrderReady && !isScanning && !isPicking;

  const product = orderDraft.productName || '';
  const recipient = orderDraft.recipientName || '';
  const totalAmount = orderDraft.totalAmount || '';
  const trackingId = orderDraft.trackingId || '';

  const parsedAmountResult =
    totalAmount.trim().length > 0 ? validateOrderPrice(totalAmount) : null;
  const isAlreadyPaid = Boolean(
    parsedAmountResult?.ok && parsedAmountResult.value === 0
  );

  const liveAmountResult = isDetailsActive ? parsedAmountResult : null;
  const amountError =
    liveAmountResult && !liveAmountResult.ok ? liveAmountResult.error : '';

  const liveRecipientResult =
    isDetailsActive && recipient.trim().length > 0
      ? validateAlphaName(recipient, FIELD_LABELS.recipientName)
      : null;
  const liveRecipientError =
    liveRecipientResult && !liveRecipientResult.ok ? liveRecipientResult.error : '';

  const isTrackingIdLocked = Boolean(orderDraft.trackingIdLocked && trackingId.trim());

  const openReceiptErrorSpotlight = useCallback(
    (error: ReceiptScanErrorState) => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
      const guide = RECEIPT_ERROR_GUIDE_CONFIG[error.sourceApp];
      const entries: SpotlightTourEntry[] = [
        {
          step: {
            id: `receipt-error-${error.sourceApp}-loop`,
            title: guide.title,
            description: guide.description,
            shape: 'rect',
            placement: 'below',
            padding: 4,
            calloutGap: 28,
            startRadiusFactor: 0.48,
            wide: true,
            helperText: 'Tap Replace Photo to upload another',
            ctaLabel: 'Got It',
            renderContent: () => (
              <ReceiptErrorGuideStepPreview
                expandImage={guide.expandImage}
                fullImage={guide.fullImage}
              />
            ),
          },
          measure: () => measureTargetRef(receiptCardRef),
        },
      ];

      startTour({
        partId: 'receipt_error_guide',
        useMockData: false,
        entries,
      });
    },
    [startTour]
  );

  const runReceiptScan = async (imageBase64: string) => {
    clearTransientFeedback();
    setReceiptError(null);
    setScanFailed(false);
    setTrackingError(null);
    setFieldErrors({});
    setIsScanning(true);

    try {
      await initializeCustomerOrder(imageBase64);
    } catch (err: any) {
      if (!isMountedRef.current) return;
      setScanFailed(true);
      const isTrackingMissing = err?.error === 'TrackingIdMissing';
      const isInvalidScreenshot = err?.error === 'InvalidScreenshot';

      if (isTrackingMissing || isInvalidScreenshot) {
        const app: ScreenshotSourceApp =
          err?.sourceApp === 'shopee' ||
          err?.sourceApp === 'lazada' ||
          err?.sourceApp === 'tiktok'
            ? err.sourceApp
            : 'unknown';
        setReceiptError({
          type: isInvalidScreenshot ? 'invalid_screenshot' : 'tracking_missing',
          sourceApp: app,
        });
        setReceiptHighlight(true);
        runHorizontalShake(receiptShakeAnim);
        scheduleFeedbackReset();
        return;
      }

      if (err?.message !== SESSION_EXPIRED_ERROR) {
        showToast(
          err?.message || 'Failed to read receipt. Please try another screenshot.'
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsScanning(false);
      }
    }
  };

  const handleUploadPress = async () => {
    if (isScanning || isPicking || isSubmitting) return;

    if (customer?.blacklisted) {
      showToast(
        customer.blacklistReason || 'Your account is currently suspended from creating new orders.'
      );
      return;
    }

    try {
      setIsPicking(true);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast('Photo library permission is required to select a receipt.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const compressed = await compressCustomerScreenshot(
          asset.uri,
          asset.width,
          asset.height
        );

        clearTransientFeedback();
        setIsConfirmed(false);
        lastNonZeroAmountRef.current = '';
        updateOrderDraft({
          orderId: null,
          ticketCode: null,
          imageUrl: compressed.base64,
          previewUri: compressed.uri,
          trackingId: '',
          productName: '',
          recipientName: '',
          price: 0,
          totalAmount: '',
          trackingIdLocked: false,
          sourceApp: undefined,
        });

        setIsPicking(false);
        await runReceiptScan(compressed.base64);
        return;
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to select image.');
    } finally {
      setIsPicking(false);
    }
  };

  const handleRetryScan = async () => {
    if (!orderDraft.imageUrl || isScanning || isPicking || isSubmitting) return;
    await runReceiptScan(orderDraft.imageUrl);
  };

  const highlightNeededReceipt = () => {
    clearTransientFeedback();
    if (isScanning) {
      setReceiptFeedback('Scanning receipt, please wait...');
      scheduleFeedbackReset();
      return;
    }
    const message = receiptError
      ? receiptError.type === 'invalid_screenshot'
        ? 'Please upload a valid order or shipping screenshot.'
        : 'Please upload a receipt showing the tracking number.'
      : hasPhoto && !isOrderReady
      ? 'Please retry scanning or replace the receipt screenshot.'
      : 'Please attach a receipt screenshot first.';
    setReceiptHighlight(true);
    setReceiptFeedback(message);
    runHorizontalShake(receiptShakeAnim);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    scheduleFeedbackReset();
  };

  const validateForm = (): boolean => {
    const errors: CreateOrderFieldErrors = {};

    const productCheck = validateRequiredText(product, FIELD_LABELS.itemName);
    if (!productCheck.ok) {
      errors.product = productCheck.error;
    }

    const recipientCheck = validateAlphaName(recipient, FIELD_LABELS.recipientName);
    if (!recipientCheck.ok) {
      errors.recipient = recipientCheck.error;
    }

    const priceCheck = validateOrderPrice(totalAmount);
    if (!priceCheck.ok) {
      errors.amount = priceCheck.error;
    }

    const trackingCheck = validateRequiredText(trackingId, FIELD_LABELS.trackingNumber);
    if (!trackingCheck.ok) {
      errors.trackingId = trackingCheck.error;
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      clearTransientFeedback();
      setDetailsHighlight(true);
      setDetailsFeedback('Please fix the highlighted order details.');
      runHorizontalShake(detailsShakeAnim);
      scheduleFeedbackReset();
      return false;
    }

    return true;
  };

  const handleCompleteOrder = async () => {
    if (!isDetailsActive || isSubmitting) return;

    const productCheck = validateRequiredText(product, FIELD_LABELS.itemName);
    const recipientCheck = validateAlphaName(recipient, FIELD_LABELS.recipientName);
    const priceCheck = validateOrderPrice(totalAmount);
    const trackingCheck = validateRequiredText(trackingId, FIELD_LABELS.trackingNumber);

    if (
      !productCheck.ok ||
      !recipientCheck.ok ||
      !priceCheck.ok ||
      !trackingCheck.ok
    ) {
      validateForm();
      return;
    }

    clearTransientFeedback();
    setTrackingError(null);
    setIsSubmitting(true);
    try {
      await confirmCustomerOrder({
        trackingId: trackingCheck.value,
        productName: productCheck.value,
        recipientName: recipientCheck.value,
        price: priceCheck.value,
      });
    } catch (err: any) {
      if (!isMountedRef.current) return;
      if (
        err?.statusCode === 409 ||
        err?.status === 409 ||
        err?.error === 'Conflict' ||
        err?.message?.toLowerCase().includes('duplicate') ||
        err?.message?.toLowerCase().includes('already registered')
      ) {
        setTrackingError(
          err?.message || 'This tracking number is already registered to an active order.'
        );
        runHorizontalShake(detailsShakeAnim);
      } else if (
        !(
          err?.statusCode === 400 &&
          (err?.error === 'OrderNotEditable' ||
            err?.message?.includes('Only PENDING_INITIALIZATION'))
        ) &&
        err?.message !== SESSION_EXPIRED_ERROR
      ) {
        showToast(err?.message || 'Failed to create order. Please try again.');
      }
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  };

  const connectorColor = isOrderReady ? BRAND_BLUE : '#e2e8f0';
  const canRetryScan =
    (scanFailed || (hasPhoto && !isOrderReady)) &&
    !receiptError &&
    !isScanning &&
    Boolean(orderDraft.imageUrl);

  const createOrderTourEntries = useMemo<readonly SpotlightTourEntry[]>(
    () => [
      {
        step: {
          id: 'create-order-receipt-intro',
          title: 'Upload Your Receipt',
          description:
            'Attach a screenshot of your delivery order and we will auto-fill your order details.',
          shape: 'rect',
          placement: 'below',
          padding: 4,
          calloutGap: 28,
          startRadiusFactor: 0.48,
          sameTargetGroup: 'create-order-receipt',
        },
        measure: () => measureTargetRef(receiptCardRef),
      },
      {
        step: {
          id: 'create-order-receipt-good',
          title: 'Use This Screenshot',
          description: `Make sure the courier ${FIELD_LABELS.trackingNumber} is clearly visible.`,
          shape: 'rect',
          placement: 'below',
          padding: 4,
          calloutGap: 28,
          wide: true,
          sameTargetGroup: 'create-order-receipt',
          renderContent: () => (
            <ReceiptScreenshotGuidePreview key="receipt-guide" variant="good" />
          ),
        },
        measure: () => measureTargetRef(receiptCardRef),
      },
      {
        step: {
          id: 'create-order-receipt-bad',
          title: 'Avoid This Screenshot',
          description: `Screenshots without the courier ${FIELD_LABELS.trackingNumber} cannot be scanned.`,
          shape: 'rect',
          placement: 'below',
          padding: 4,
          calloutGap: 28,
          wide: true,
          sameTargetGroup: 'create-order-receipt',
          renderContent: () => (
            <ReceiptScreenshotGuidePreview key="receipt-guide" variant="bad" />
          ),
        },
        measure: () => measureTargetRef(receiptCardRef),
      },
      {
        step: {
          id: 'create-order-details',
          title: 'Review Order Details',
          description:
            'Double-check the auto-filled details and payment method, then submit.',
          ctaLabel: 'Got It',
          shape: 'rect',
          placement: 'above',
          padding: 4,
        },
        measure: () => measureTargetRef(detailsCardRef),
      },
    ],
    []
  );

  // First-time user onboarding: trigger once for brand-new accounts with zero orders
  const createOrderTourEntriesRef = useRef(createOrderTourEntries);
  createOrderTourEntriesRef.current = createOrderTourEntries;

  useEffect(() => {
    const customerId = customer?.id;
    if (
      activeScreen !== 'create_order' ||
      isOrdersLoading ||
      orders.length > 0 ||
      !customerId
    ) {
      return;
    }

    const timer = setTimeout(() => {
      void startFirstTimeTour({
        customerId,
        partId: 'create_order',
        entries: createOrderTourEntriesRef.current,
        useMockData: false,
        onBeforeStart: () => {
          resetReceiptGuideProvider();
          scrollViewRef.current?.scrollTo({ y: 0, animated: false });
        },
      });
    }, 260);

    return () => clearTimeout(timer);
  }, [
    activeScreen,
    customer?.id,
    isOrdersLoading,
    orders.length,
    startFirstTimeTour,
  ]);

  useSpotlightReplay({
    partId: 'create_order',
    isActiveScreen: activeScreen === 'create_order',
    entriesRef: createOrderTourEntriesRef,
    useMockData: false,
    delayMs: 320,
    onBeforeStart: () => {
      resetReceiptGuideProvider();
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    },
  });

  // Single display-state boundary for the New Order tutorial demo (zero mutation of real orderDraft)
  const displayPreviewSource = tutorialDemo.isActive
    ? tutorialDemo.previewSource
    : previewSourceUri;
  const displayIsScanning = tutorialDemo.isActive
    ? tutorialDemo.isScanning
    : isScanning;
  const displayIsOrderReady = tutorialDemo.isActive
    ? tutorialDemo.isOrderReady
    : isOrderReady;
  const displayIsDetailsActive = tutorialDemo.isActive
    ? tutorialDemo.isDetailsActive
    : isDetailsActive;
  const displayConnectorColor = displayIsOrderReady ? BRAND_BLUE : '#e2e8f0';
  const displayProduct = tutorialDemo.isActive ? tutorialDemo.product : product;
  const displayRecipient = tutorialDemo.isActive ? tutorialDemo.recipient : recipient;
  const displayTotalAmount = tutorialDemo.isActive ? tutorialDemo.totalAmount : totalAmount;
  const displayTrackingId = tutorialDemo.isActive ? tutorialDemo.trackingId : trackingId;
  const displayIsTrackingIdLocked = tutorialDemo.isActive
    ? tutorialDemo.isTrackingIdLocked
    : isTrackingIdLocked;
  const displayIsAlreadyPaid = tutorialDemo.isActive ? false : isAlreadyPaid;

  return (
    <View className="flex-1 bg-[#215cd4]">
      <StatusBar style="light" />

      <AppHeader
        title={SCREEN_TITLES.addOrder}
        subtitle={HUB_INFO.name}
        subtitleUppercase={false}
        showBackButton
        centerTitle
        backgroundColor={BRAND_BLUE}
        onBack={handleBack}
        onHelp={openHelpSheet}
      />

      {/* Main Curved Sheet */}
      <View className="flex-1 bg-[#f8fafc] rounded-t-[32px] overflow-hidden">
        <KeyboardAwareScrollView
          scrollRef={scrollViewRef}
          extraScrollPadding={36}
          showsVerticalScrollIndicator={false}
          className="flex-1"
          contentContainerStyle={{
            flexGrow: 1,
            minHeight: INITIAL_HEIGHT - 140,
            paddingBottom: 24,
          }}
        >
            <View className="px-4 pt-[14px] pb-3">
              {/* Step 1: Receipt Screenshot (wrap entire step row including left step badge for dead-center spotlight) */}
            <View ref={receiptCardRef} collapsable={false}>
              <CreateOrderStepRow
                stepNumber={1}
                isDone={displayIsOrderReady}
                isActive={!displayIsOrderReady}
                isError={receiptHighlight}
                bottomLineColor={displayConnectorColor}
                contentPaddingBottom={10}
              >
                <CreateOrderReceiptCard
                  previewSource={displayPreviewSource}
                  isOrderReady={displayIsOrderReady}
                  isPicking={isPicking}
                  isScanning={displayIsScanning}
                  isSubmitting={isSubmitting}
                  canRetry={tutorialDemo.isActive ? false : canRetryScan}
                  receiptError={tutorialDemo.isActive ? null : receiptError}
                  isHighlighted={receiptHighlight}
                  feedbackMessage={tutorialDemo.isActive ? null : receiptFeedback}
                  shakeAnim={receiptShakeAnim}
                  onUploadPress={handleUploadPress}
                  onRetryScan={handleRetryScan}
                  onShowErrorGuide={
                    receiptError
                      ? () => openReceiptErrorSpotlight(receiptError)
                      : undefined
                  }
                />
              </CreateOrderStepRow>
            </View>

            {/* Step 2: Order Details (wrap entire step row including left step badge for dead-center spotlight) */}
            <View ref={detailsCardRef} collapsable={false}>
              <CreateOrderStepRow
                stepNumber={2}
                isActive={displayIsDetailsActive}
                isError={detailsHighlight}
                topLineColor={displayConnectorColor}
              >
                <CreateOrderDetailsCard
                isActive={displayIsDetailsActive}
                isScanning={displayIsScanning}
                isHighlighted={detailsHighlight}
                feedbackMessage={tutorialDemo.isActive ? null : detailsFeedback}
                shakeAnim={detailsShakeAnim}
                product={displayProduct}
                recipient={displayRecipient}
                totalAmount={displayTotalAmount}
                isAlreadyPaid={displayIsAlreadyPaid}
                trackingId={displayTrackingId}
                isTrackingIdLocked={displayIsTrackingIdLocked}
                disableInputAnimation={tutorialDemo.isActive}
                fieldErrors={{
                  ...fieldErrors,
                  recipient: fieldErrors.recipient || liveRecipientError || undefined,
                }}
                amountError={amountError}
                trackingError={trackingError}
                onChangeProduct={(text) => {
                  if (fieldErrors.product) {
                    setFieldErrors((prev) => ({ ...prev, product: undefined }));
                  }
                  updateOrderDraft({ productName: text });
                }}
                onChangeRecipient={(text) => {
                  if (fieldErrors.recipient) {
                    setFieldErrors((prev) => ({ ...prev, recipient: undefined }));
                  }
                  updateOrderDraft({ recipientName: text });
                }}
                onChangeAmount={(text) => {
                  if (fieldErrors.amount) {
                    setFieldErrors((prev) => ({ ...prev, amount: undefined }));
                  }
                  const parsed = validateOrderPrice(text);
                  if (parsed.ok && parsed.value > 0) {
                    lastNonZeroAmountRef.current = text;
                  }
                  updateOrderDraft({ totalAmount: text });
                }}
                onToggleAlreadyPaid={(checked) => {
                  if (fieldErrors.amount) {
                    setFieldErrors((prev) => ({ ...prev, amount: undefined }));
                  }
                  if (checked) {
                    if (parsedAmountResult?.ok && parsedAmountResult.value > 0) {
                      lastNonZeroAmountRef.current = totalAmount;
                    }
                    updateOrderDraft({ totalAmount: '0' });
                  } else {
                    updateOrderDraft({ totalAmount: lastNonZeroAmountRef.current || '' });
                  }
                }}
                onChangeTrackingId={(text) => {
                  if (isTrackingIdLocked) return;
                  if (fieldErrors.trackingId) {
                    setFieldErrors((prev) => ({ ...prev, trackingId: undefined }));
                  }
                  if (trackingError) setTrackingError(null);
                  updateOrderDraft({ trackingId: text });
                }}
                onLockedPress={highlightNeededReceipt}
              />
              </CreateOrderStepRow>
            </View>
            </View>

            {/* Bottom Action Area pinned to original bottom via fixed minHeight (never jumps with keyboard) */}
            <View className="px-4 pb-5" style={{ marginTop: 'auto', paddingTop: 24 }}>
              <ConfirmationSubmitSection
                title="I confirm that these order details are correct"
                subtitle="Please make sure the order total and tracking number match your delivery receipt."
                buttonLabel={ACTION_LABELS.createOrder}
                errorMessage="Please check the confirmation box before submitting."
                isChecked={isConfirmed}
                onCheckedChange={setIsConfirmed}
                onValidate={validateForm}
                onSubmit={handleCompleteOrder}
                isLoading={isSubmitting}
                isLocked={!isDetailsActive}
                onLockedPress={highlightNeededReceipt}
                validateBeforeCheck
                themeColor={BRAND_BLUE}
              />
            </View>
          </KeyboardAwareScrollView>
      </View>
    </View>
  );
};

export default CreateOrderScreen;
