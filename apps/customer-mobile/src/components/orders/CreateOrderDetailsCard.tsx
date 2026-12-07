import React, { useRef } from "react";
import { View, Text, TouchableOpacity, Animated, Keyboard } from "react-native";
import { FloatingInput, type FloatingInputHandle } from "../common/FloatingInput";
import { FieldError } from "../common/FieldError";
import { FIELD_LABELS, SECTION_TITLES } from "../../constants/terminology";

const BRAND_BLUE = "#215cd4";

const CARD_SHADOW = {
  shadowColor: "#111827",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.04,
  shadowRadius: 8,
  elevation: 2,
};

export interface CreateOrderFieldErrors {
  product?: string;
  recipient?: string;
  amount?: string;
  trackingId?: string;
}

export interface CreateOrderDetailsCardProps {
  readonly isActive: boolean;
  readonly isScanning: boolean;
  readonly isHighlighted: boolean;
  readonly feedbackMessage: string | null;
  readonly shakeAnim: Animated.Value;
  readonly product: string;
  readonly recipient: string;
  readonly totalAmount: string;
  readonly isAlreadyPaid: boolean;
  readonly trackingId: string;
  readonly isTrackingIdLocked: boolean;
  readonly disableInputAnimation?: boolean;
  readonly fieldErrors: CreateOrderFieldErrors;
  readonly amountError: string;
  readonly trackingError: string | null;
  readonly onChangeProduct: (text: string) => void;
  readonly onChangeRecipient: (text: string) => void;
  readonly onChangeAmount: (text: string) => void;
  readonly onToggleAlreadyPaid: (checked: boolean) => void;
  readonly onChangeTrackingId: (text: string) => void;
  readonly onLockedPress: () => void;
}

/**
 * Step 2 card displaying progressive-unlock order detail fields using shared FloatingInput.
 */
export const CreateOrderDetailsCard: React.FC<CreateOrderDetailsCardProps> = ({
  isActive,
  isScanning,
  isHighlighted,
  feedbackMessage,
  shakeAnim,
  product,
  recipient,
  totalAmount,
  isAlreadyPaid,
  trackingId,
  isTrackingIdLocked,
  disableInputAnimation = false,
  fieldErrors,
  amountError,
  trackingError,
  onChangeProduct,
  onChangeRecipient,
  onChangeAmount,
  onToggleAlreadyPaid,
  onChangeTrackingId,
  onLockedPress,
}) => {
  const recipientInputRef = useRef<FloatingInputHandle | null>(null);
  const amountInputRef = useRef<FloatingInputHandle | null>(null);
  const trackingInputRef = useRef<FloatingInputHandle | null>(null);

  const hasAmountField = !isAlreadyPaid;
  const hasEditableTracking = !isTrackingIdLocked;

  return (
    <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
      <View
        className="rounded-[16px] p-3.5 border relative"
        style={[
          CARD_SHADOW,
          {
            backgroundColor: isHighlighted ? "#fff5f5" : "#ffffff",
            borderColor: isHighlighted ? "#fca5a5" : "#f1f5f9",
          },
        ]}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between mb-2.5">
          <Text className="text-[11px] font-bold text-[#94a3b8] uppercase tracking-[0.55px]">
            {SECTION_TITLES.orderDetails}
          </Text>
          {isScanning ? (
            <Text className="text-[11px] font-medium text-[#215cd4]">
              Auto-filling...
            </Text>
          ) : null}
        </View>

        {/* Form Fields */}
        <View
          style={{ opacity: isActive ? 1 : 0.45 }}
          pointerEvents={isActive ? "auto" : "none"}
        >
          <FloatingInput
            label={FIELD_LABELS.itemName}
            value={product}
            editable={isActive}
            disableLabelAnimation={disableInputAnimation}
            focusedBorderColor={BRAND_BLUE}
            error={fieldErrors.product}
            containerStyle={{ marginBottom: 8 }}
            onChangeText={onChangeProduct}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => recipientInputRef.current?.focus()}
          />

          <FloatingInput
            inputRef={recipientInputRef}
            label={FIELD_LABELS.recipientName}
            value={recipient}
            editable={isActive}
            disableLabelAnimation={disableInputAnimation}
            focusedBorderColor={BRAND_BLUE}
            error={fieldErrors.recipient}
            containerStyle={{ marginBottom: 8 }}
            onChangeText={onChangeRecipient}
            returnKeyType={hasAmountField || hasEditableTracking ? "next" : "done"}
            submitBehavior={hasAmountField || hasEditableTracking ? "submit" : "blurAndSubmit"}
            onSubmitEditing={() => {
              if (hasAmountField) {
                amountInputRef.current?.focus();
              } else if (hasEditableTracking) {
                trackingInputRef.current?.focus();
              } else {
                Keyboard.dismiss();
              }
            }}
          />

          {/* Payment Method Toggle */}
          <View className="mb-2">
            <Text className="text-[10.5px] font-bold text-[#94a3b8] uppercase tracking-[0.5px] mb-1.5 ml-0.5 py-1">
              {FIELD_LABELS.paymentMethod}
            </Text>
            <View className="flex-row bg-[#f1f5f9] border border-[#e2e8f0] p-1 rounded-[10px]">
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={!isActive}
                onPress={() => {
                  if (isAlreadyPaid) onToggleAlreadyPaid(false);
                }}
                className="flex-1 py-2.5 rounded-[8px] items-center justify-center"
                style={
                  !isAlreadyPaid
                    ? isActive
                      ? { backgroundColor: BRAND_BLUE, ...CARD_SHADOW }
                      : { backgroundColor: "#ffffff" }
                    : undefined
                }
              >
                <Text
                  className={`text-[12px] font-semibold ${
                    !isAlreadyPaid
                      ? isActive
                        ? "text-white"
                        : "text-[#64748b]"
                      : "text-[#475569]"
                  }`}
                >
                  {FIELD_LABELS.cashOnDelivery}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={!isActive}
                onPress={() => {
                  if (!isAlreadyPaid) onToggleAlreadyPaid(true);
                }}
                className="flex-1 py-2 rounded-[8px] items-center justify-center"
                style={
                  isAlreadyPaid
                    ? isActive
                      ? { backgroundColor: BRAND_BLUE, ...CARD_SHADOW }
                      : { backgroundColor: "#ffffff" }
                    : undefined
                }
              >
                <Text
                  className={`text-[12px] font-semibold ${
                    isAlreadyPaid
                      ? isActive
                        ? "text-white"
                        : "text-[#64748b]"
                      : "text-[#475569]"
                  }`}
                >
                  {FIELD_LABELS.alreadyPaid}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ minHeight: 64, justifyContent: "center" }}>
              {isAlreadyPaid ? (
                <Text
                  className={`text-[11.5px] text-right px-2 ${
                    isActive ? "text-[#215cd4]" : "text-[#64748b]"
                  }`}
                >
                  Prepaid — no cash to pay at the hub.
                </Text>
              ) : (
                <FloatingInput
                  inputRef={amountInputRef}
                  label={FIELD_LABELS.orderTotal}
                  value={totalAmount}
                  editable={isActive}
                  disableLabelAnimation={disableInputAnimation}
                  focusedBorderColor={BRAND_BLUE}
                  error={fieldErrors.amount || amountError}
                  keyboardType="numeric"
                  containerStyle={{ marginTop: 8, marginBottom: 0 }}
                  onChangeText={onChangeAmount}
                  returnKeyType={hasEditableTracking ? "next" : "done"}
                  submitBehavior={hasEditableTracking ? "submit" : "blurAndSubmit"}
                  onSubmitEditing={() => {
                    if (hasEditableTracking) {
                      trackingInputRef.current?.focus();
                    } else {
                      Keyboard.dismiss();
                    }
                  }}
                />
              )}
            </View>
          </View>

          <FloatingInput
            inputRef={trackingInputRef}
            label={FIELD_LABELS.trackingNumber}
            value={trackingId}
            editable={isActive && !isTrackingIdLocked}
            disableLabelAnimation={disableInputAnimation}
            focusedBorderColor={BRAND_BLUE}
            error={fieldErrors.trackingId || trackingError || undefined}
            autoCapitalize="characters"
            containerStyle={{ marginBottom: 0 }}
            onChangeText={onChangeTrackingId}
            returnKeyType="done"
            onSubmitEditing={Keyboard.dismiss}
            rightElement={
              isTrackingIdLocked ? (
                <View className="bg-[#eff6ff] px-2 py-0.5 rounded-full">
                  <Text className="text-[10px] font-bold text-[#215cd4]">
                    Verified
                  </Text>
                </View>
              ) : undefined
            }
          />
        </View>

        {feedbackMessage ? (
          <FieldError message={feedbackMessage} color="#dc2626" />
        ) : null}

        {/* Transparent Tap-Capture Overlay when Locked */}
        {!isActive && (
          <TouchableOpacity
            activeOpacity={1}
            onPress={onLockedPress}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          />
        )}
      </View>
    </Animated.View>
  );
};

export default CreateOrderDetailsCard;
