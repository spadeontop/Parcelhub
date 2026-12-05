import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useAuthSession } from '../../context/AuthSessionContext';
import { V1ApiError } from '../../services/apiClient';
import { ACTION_LABELS, FIELD_LABELS } from '../../constants/terminology';
import { FormCardHeader } from '../common/FormCardHeader';
import { VerificationCodeInput } from '../common/VerificationCodeInput';
import { FloatingInput } from '../common/FloatingInput';
import { FieldError } from '../common/FieldError';
import { StepTransition } from '../common/StepTransition';
import type { SlideDirection } from '../common/motion';

interface DeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
}

type DeleteStep = 'warning' | 'otp' | 'password';

const STEP_ORDER: Record<DeleteStep, number> = {
  warning: 1,
  otp: 2,
  password: 3,
};

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  visible,
  onClose,
}) => {
  const {
    customer,
    sendDeleteAccountOtp,
    verifyDeleteAccountOtp,
    deleteCustomerAccount,
  } = useAuthSession();

  const [step, setStep] = useState<DeleteStep>('warning');
  const prevStepRef = useRef<DeleteStep>('warning');
  const stepDirection: SlideDirection =
    STEP_ORDER[step] >= STEP_ORDER[prevStepRef.current] ? 'forward' : 'backward';
  prevStepRef.current = step;

  const [otpCode, setOtpCode] = useState<string>('');
  const [deleteAccountToken, setDeleteAccountToken] = useState<string | null>(null);
  const [password, setPassword] = useState<string>('');
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isActiveOrdersError, setIsActiveOrdersError] = useState<boolean>(false);

  useEffect(() => {
    if (!visible) {
      setStep('warning');
      prevStepRef.current = 'warning';
      setOtpCode('');
      setDeleteAccountToken(null);
      setPassword('');
      setResendCooldown(0);
      setIsSubmitting(false);
      setIsResending(false);
      setErrorMessage(null);
      setIsActiveOrdersError(false);
    }
  }, [visible]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleClose = () => {
    if (isSubmitting || isResending) return;
    Keyboard.dismiss();
    onClose();
  };

  const clearError = () => {
    if (errorMessage) {
      setErrorMessage(null);
      setIsActiveOrdersError(false);
    }
  };

  const handleSendOtp = async (fromResend = false) => {
    if (isSubmitting || isResending) return;
    if (fromResend && resendCooldown > 0) return;

    if (fromResend) {
      setIsResending(true);
    } else {
      setIsSubmitting(true);
    }
    setErrorMessage(null);
    setIsActiveOrdersError(false);

    try {
      const res = await sendDeleteAccountOtp();
      setResendCooldown(res.retryAfterSeconds ?? 60);
      setOtpCode('');
      if (!fromResend) {
        Keyboard.dismiss();
        setStep('otp');
      }
    } catch (err) {
      if (err instanceof V1ApiError) {
        if (err.statusCode === 409 && err.error === 'ActiveOrdersExist') {
          setIsActiveOrdersError(true);
        }
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to send verification code. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
      setIsResending(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (isSubmitting || isResending) return;
    const trimmedCode = otpCode.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      setIsActiveOrdersError(false);
      setErrorMessage('Enter the 6-digit verification code.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setIsActiveOrdersError(false);

    try {
      const res = await verifyDeleteAccountOtp(trimmedCode);
      setDeleteAccountToken(res.deleteAccountToken);
      setPassword('');
      Keyboard.dismiss();
      setStep('password');
    } catch (err) {
      if (err instanceof V1ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Invalid or expired verification code.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isSubmitting || isResending) return;

    if (!deleteAccountToken) {
      setStep('warning');
      setErrorMessage('Your verification session expired. Please request a new code.');
      return;
    }

    if (!password.trim()) {
      setIsActiveOrdersError(false);
      setErrorMessage('Please enter your current password to confirm.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setIsActiveOrdersError(false);

    try {
      await deleteCustomerAccount(deleteAccountToken, password);
      onClose();
    } catch (err) {
      if (err instanceof V1ApiError) {
        if (err.statusCode === 409 && err.error === 'ActiveOrdersExist') {
          setIsActiveOrdersError(true);
          setErrorMessage(err.message);
        } else if (err.statusCode === 401 && err.error === 'InvalidDeleteToken') {
          setDeleteAccountToken(null);
          setPassword('');
          setStep('warning');
          setErrorMessage(err.message);
        } else {
          setErrorMessage(err.message);
        }
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to delete account. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!visible) return null;

  const stepNumber = STEP_ORDER[step];
  const emailDisplay = customer?.email || 'your registered email';

  const headerTitle =
    step === 'warning'
      ? 'Delete Account'
      : step === 'otp'
        ? 'Verify your email'
        : 'Confirm your password';

  const headerSubtitle =
    step === 'warning' ? (
      'We will send a 6-digit verification code to your registered email first.'
    ) : step === 'otp' ? (
      <>
        We sent a 6-digit code to{' '}
        <Text className="font-bold text-[#1e293b]">{emailDisplay}</Text>
      </>
    ) : (
      'Enter your current password to permanently delete your account.'
    );

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-black/60 justify-center items-center px-5"
      >
        <View className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl overflow-hidden">
          <FormCardHeader
            step={stepNumber}
            totalSteps={3}
            title={headerTitle}
            subtitle={headerSubtitle}
          />

          <StepTransition stepKey={step} direction={stepDirection}>
            {step === 'warning' ? (
              <View>
                <View className="p-3 bg-red-50/80 border border-red-100 rounded-xl">
                  <Text className="text-[11px] font-semibold text-red-800 leading-snug">
                    Your personal contact details and sign-in credentials will be permanently erased, and unpaid order drafts will be cancelled. Accounts with active parcels or pending refunds cannot be deleted until resolved.
                  </Text>
                </View>

                {errorMessage ? (
                  <View
                    className="mt-3 p-3 rounded-xl border"
                    style={{
                      backgroundColor: isActiveOrdersError ? '#fffbeb' : '#fef2f2',
                      borderColor: isActiveOrdersError ? '#fde68a' : '#fecaca',
                    }}
                  >
                    <Text
                      className="text-[11px] font-medium leading-snug"
                      style={{
                        color: isActiveOrdersError ? '#92400e' : '#b91c1c',
                      }}
                    >
                      {errorMessage}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {step === 'otp' ? (
              <View>
                <View className="mt-2 mb-1">
                  <VerificationCodeInput
                    autoFocus
                    value={otpCode}
                    length={6}
                    onChangeText={(value) => {
                      setOtpCode(value);
                      clearError();
                    }}
                    onSubmit={handleVerifyOtp}
                  />
                  {errorMessage ? <FieldError message={errorMessage} /> : null}
                </View>

                <Text className="text-center text-[#64748b] text-xs mt-3">
                  Didn&apos;t receive a code?{' '}
                  <Text
                    accessibilityRole="button"
                    onPress={() => handleSendOtp(true)}
                    style={{
                      fontWeight: '700',
                      color:
                        resendCooldown > 0 || isResending || isSubmitting
                          ? '#94a3b8'
                          : '#2563eb',
                    }}
                  >
                    {isResending
                      ? 'Sending...'
                      : resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : ACTION_LABELS.resendCode}
                  </Text>
                </Text>
              </View>
            ) : null}

            {step === 'password' ? (
              <View>
                <View className="mt-1">
                  <FloatingInput
                    label={FIELD_LABELS.password}
                    accessibilityLabel={FIELD_LABELS.password}
                    autoCapitalize="none"
                    autoCorrect={false}
                    isPassword
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value);
                      clearError();
                    }}
                    error={!isActiveOrdersError && errorMessage ? errorMessage : undefined}
                    returnKeyType="done"
                    onSubmitEditing={handleConfirmDelete}
                    containerStyle={{ marginBottom: 0 }}
                  />
                </View>

                {isActiveOrdersError && errorMessage ? (
                  <View
                    className="mt-3 p-3 rounded-xl border"
                    style={{
                      backgroundColor: '#fffbeb',
                      borderColor: '#fde68a',
                    }}
                  >
                    <Text
                      className="text-[11px] font-medium leading-snug"
                      style={{ color: '#92400e' }}
                    >
                      {errorMessage}
                    </Text>
                  </View>
                ) : null}

                <Text className="text-[11px] font-normal text-[#94a3b8] mt-2 px-1">
                  A confirmation email will be sent once your account is deleted.
                </Text>
              </View>
            ) : null}
          </StepTransition>

          {/* Action Buttons */}
          <View className="flex-row items-center gap-3 mt-5">
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={
                step === 'warning'
                  ? () => handleSendOtp(false)
                  : step === 'otp'
                    ? handleVerifyOtp
                    : handleConfirmDelete
              }
              disabled={isSubmitting || isResending}
              className="flex-1 h-12 rounded-xl items-center justify-center shadow-sm"
              style={{
                backgroundColor: step === 'otp' ? '#2563eb' : '#ef4444',
                opacity: isSubmitting || isResending ? 0.65 : 1,
              }}
              accessibilityLabel={
                step === 'warning'
                  ? ACTION_LABELS.sendCode
                  : step === 'otp'
                    ? ACTION_LABELS.verifyCode
                    : ACTION_LABELS.deleteAccount
              }
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-white text-sm font-semibold tracking-wide">
                  {step === 'warning'
                    ? ACTION_LABELS.sendCode
                    : step === 'otp'
                      ? ACTION_LABELS.verifyCode
                      : ACTION_LABELS.deleteAccount}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleClose}
              disabled={isSubmitting || isResending}
              className="flex-1 h-12 rounded-xl bg-white border border-gray-300 items-center justify-center"
              style={{ opacity: isSubmitting || isResending ? 0.5 : 1 }}
              accessibilityLabel={ACTION_LABELS.cancel}
            >
              <Text className="text-gray-700 text-sm font-semibold tracking-wide">
                {ACTION_LABELS.cancel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
