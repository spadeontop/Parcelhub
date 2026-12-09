import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useAuthSession } from '../../context/AuthSessionContext';
import { useToast } from '../../context/ToastContext';
import { customerApi } from '../../services/customerApi';
import { FloatingInput, type FloatingInputHandle } from '../common/FloatingInput';
import { KeyboardAwareModalContainer } from '../common/KeyboardAwareModalContainer';
import { ACTION_LABELS, FIELD_LABELS } from '../../constants/terminology';

interface EditContactModalProps {
  visible: boolean;
  onClose: () => void;
  maskedEmail: string;
  maskedPhone: string;
}

export const EditContactModal: React.FC<EditContactModalProps> = ({
  visible,
  onClose,
  maskedEmail,
}) => {
  const { customer, authToken, refetchProfile } = useAuthSession();
  const { showToast } = useToast();

  const [firstName, setFirstName] = useState<string>(customer?.firstName || '');
  const [middleInitial, setMiddleInitial] = useState<string>(customer?.middleInitial || '');
  const [lastName, setLastName] = useState<string>(customer?.lastName || '');
  const [phoneNumber, setPhoneNumber] = useState<string>(customer?.phoneNumber || '');
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [timerSeconds, setTimerSeconds] = useState<number>(60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [isSendingCode, setIsSendingCode] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const middleInitialRef = useRef<FloatingInputHandle | null>(null);
  const lastNameRef = useRef<FloatingInputHandle | null>(null);
  const phoneRef = useRef<FloatingInputHandle | null>(null);
  const verificationCodeRef = useRef<FloatingInputHandle | null>(null);

  // Sync inputs whenever modal becomes visible
  useEffect(() => {
    if (visible) {
      setFirstName(customer?.firstName || '');
      setMiddleInitial(customer?.middleInitial || '');
      setLastName(customer?.lastName || '');
      setPhoneNumber(customer?.phoneNumber || '');
      setVerificationCode('');
      setTimerSeconds(60);
      setIsTimerRunning(false);
      setIsSendingCode(false);
      setIsSaving(false);
    }
  }, [visible, customer]);

  // Countdown timer effect
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (visible && isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [visible, isTimerRunning, timerSeconds]);

  const formatCountdown = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSendCode = async () => {
    if (isSendingCode || (isTimerRunning && timerSeconds > 0)) return;
    if (!authToken) {
      showToast('Session expired. Please sign in again.');
      return;
    }

    setIsSendingCode(true);
    try {
      const res = await customerApi.sendUpdateProfileOtp(authToken);
      const cooldown = res.retryAfterSeconds > 0 ? res.retryAfterSeconds : 60;
      setTimerSeconds(cooldown);
      setIsTimerRunning(true);
      showToast(`Verification code sent to ${maskedEmail}!`);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to send verification code. Please try again.';
      showToast(message);
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleSaveChanges = async () => {
    if (isSaving) return;

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedMiddle = middleInitial.trim();
    const trimmedPhone = phoneNumber.trim();
    const trimmedCode = verificationCode.trim();

    if (!trimmedFirst || !trimmedLast) {
      showToast('First and last name cannot be empty.');
      return;
    }
    if (!trimmedPhone) {
      showToast('Phone number cannot be empty.');
      return;
    }
    if (!trimmedCode || trimmedCode.length < 6) {
      showToast('Please enter the 6-digit verification code.');
      return;
    }
    if (!authToken) {
      showToast('Session expired. Please sign in again.');
      return;
    }

    setIsSaving(true);
    try {
      await customerApi.updateProfile(authToken, {
        firstName: trimmedFirst,
        lastName: trimmedLast,
        middleInitial: trimmedMiddle || null,
        phoneNumber: trimmedPhone,
        code: trimmedCode,
      });
      await refetchProfile().catch(() => {});
      showToast('Contact details updated successfully.');
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to update contact details. Please try again.';
      showToast(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscardChanges = () => {
    onClose();
  };

  return (
    <KeyboardAwareModalContainer
      visible={visible}
      onRequestClose={onClose}
      header={
        <View className="flex-row items-center justify-between pb-3 border-b border-[#f1f5f9]">
          <View className="flex-1 pr-2">
            <Text className="text-[16px] font-bold text-[#1e293b]">
              Edit Contact Details
            </Text>
            <Text className="text-[11px] font-medium text-[#64748b]">
              Update your name and phone number
            </Text>
          </View>

          {/* Close Button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleDiscardChanges}
            className="w-7 h-7 rounded-full bg-[#f1f5f9] items-center justify-center -mr-1 -mt-0.5"
            accessibilityLabel="Close"
          >
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
              <Path
                d="M18 6L6 18M6 6l12 12"
                stroke="#64748b"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>
        </View>
      }
    >
      {/* Form Fields using FloatingInput */}
      <View>
        {/* Row 1: First Name & M.I. */}
        <View className="flex-row items-center gap-[10px]">
          {/* First Name */}
          <View className="flex-1">
            <FloatingInput
              label={FIELD_LABELS.firstName}
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => middleInitialRef.current?.focus()}
            />
          </View>

          {/* M.I. */}
          <View className="w-[80px]">
            <FloatingInput
              inputRef={middleInitialRef}
              label={FIELD_LABELS.middleInitialShort}
              value={middleInitial}
              onChangeText={setMiddleInitial}
              maxLength={2}
              autoCapitalize="characters"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => lastNameRef.current?.focus()}
            />
          </View>
        </View>

        {/* Row 2: Last Name */}
        <FloatingInput
          inputRef={lastNameRef}
          label={FIELD_LABELS.lastName}
          value={lastName}
          onChangeText={setLastName}
          autoCapitalize="words"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => phoneRef.current?.focus()}
        />

        {/* Row 3: Phone number */}
        <FloatingInput
          inputRef={phoneRef}
          label={FIELD_LABELS.phoneNumber}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => verificationCodeRef.current?.focus()}
        />

        {/* Row 4: Verification Code */}
        <FloatingInput
          inputRef={verificationCodeRef}
          label={FIELD_LABELS.verificationCode}
          value={verificationCode}
          onChangeText={setVerificationCode}
          keyboardType="number-pad"
          maxLength={6}
          returnKeyType="done"
          onSubmitEditing={Keyboard.dismiss}
                  rightElement={
                    isSendingCode ? (
                      <ActivityIndicator size="small" color="#2563eb" />
                    ) : isTimerRunning && timerSeconds > 0 ? (
                      <Text className="text-[12px] font-bold text-gray-500">
                        {formatCountdown(timerSeconds)}
                      </Text>
                    ) : (
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={handleSendCode}
                        disabled={isSaving}
                      >
                        <Text className="text-[12px] font-bold text-[#2563eb]">
                          {ACTION_LABELS.sendCode}
                        </Text>
                      </TouchableOpacity>
                    )
                  }
                />

                {/* Info Notice Banner */}
                <View className="bg-[#f8fafc] border border-[#f1f5f9] rounded-[10px] p-[11px] flex-row items-start mb-3">
                  <Svg
                    width={16}
                    height={16}
                    viewBox="0 0 24 24"
                    fill="none"
                    style={{ marginTop: 1 }}
                  >
                    <Path
                      d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
                      stroke="#64748b"
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <Path
                      d="M12 16V12M12 8H12.01"
                      stroke="#64748b"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                  <Text className="text-[11px] font-normal text-[#64748b] leading-[15px] ml-2 flex-1">
                    A 6-digit verification code will be sent to your email to confirm changes.
                  </Text>
                </View>

                {/* Modal Actions */}
                <View className="flex-row items-center gap-[10px] pt-1">
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleSaveChanges}
                    disabled={isSaving}
                    className={`flex-1 h-[44px] bg-[#2563eb] rounded-[12px] items-center justify-center active:bg-blue-700 ${isSaving ? 'opacity-60' : ''}`}
                  >
                    {isSaving ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Text className="text-[14px] font-bold text-white">
                        {ACTION_LABELS.saveChanges}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleDiscardChanges}
                    disabled={isSaving}
                    className="flex-1 h-[44px] bg-white border border-[#cbd5e1] rounded-[12px] items-center justify-center active:bg-slate-50"
                  >
                    <Text className="text-[14px] font-bold text-[#334155]">
                      {ACTION_LABELS.cancel}
                    </Text>
                  </TouchableOpacity>
        </View>
      </View>
    </KeyboardAwareModalContainer>
  );
};

export default EditContactModal;
