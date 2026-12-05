import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useAuthSession } from '../../context/AuthSessionContext';
import { V1ApiError } from '../../services/apiClient';
import { ACTION_LABELS } from '../../constants/terminology';

interface DeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
}

type DeleteStep = 'warning' | 'otp' | 'password';

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  visible,
  onClose,
}) => {
  const {
    sendDeleteAccountOtp,
    verifyDeleteAccountOtp,
    deleteCustomerAccount,
  } = useAuthSession();

  const [step, setStep] = useState<DeleteStep>('warning');
  const [otpCode, setOtpCode] = useState<string>('');
  const [deleteAccountToken, setDeleteAccountToken] = useState<string | null>(null);
  const [password, setPassword] = useState<string>('');
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isActiveOrdersError, setIsActiveOrdersError] = useState<boolean>(false);

  useEffect(() => {
    if (!visible) {
      setStep('warning');
      setOtpCode('');
      setDeleteAccountToken(null);
      setPassword('');
      setResendCooldown(0);
      setIsSubmitting(false);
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
    if (isSubmitting) return;
    onClose();
  };

  const clearError = () => {
    if (errorMessage) {
      setErrorMessage(null);
      setIsActiveOrdersError(false);
    }
  };

  const handleSendOtp = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    setIsActiveOrdersError(false);

    try {
      const res = await sendDeleteAccountOtp();
      setResendCooldown(res.retryAfterSeconds ?? 60);
      setOtpCode('');
      setStep('otp');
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
    }
  };

  const handleVerifyOtp = async () => {
    if (isSubmitting) return;
    const trimmedCode = otpCode.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      setIsActiveOrdersError(false);
      setErrorMessage('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setIsActiveOrdersError(false);

    try {
      const res = await verifyDeleteAccountOtp(trimmedCode);
      setDeleteAccountToken(res.deleteAccountToken);
      setPassword('');
      setStep('password');
    } catch (err) {
      if (err instanceof V1ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to verify code. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (isSubmitting) return;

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

  const stepNumber = step === 'warning' ? 1 : step === 'otp' ? 2 : 3;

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
        <View className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl">
          {/* Header with Step Indicator */}
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-gray-900 tracking-tight">
              Delete Account
            </Text>
            <Text className="text-[11px] font-semibold text-gray-400 uppercase">
              Step {stepNumber} of 3
            </Text>
          </View>

          {step === 'warning' ? (
            <>
              <Text className="text-xs font-normal text-gray-600 mt-3 leading-relaxed">
                Are you sure you want to permanently delete your account? We will send a 6-digit verification code to your registered email first.
              </Text>

              <View className="mt-4 p-3 bg-red-50/80 border border-red-100 rounded-xl">
                <Text className="text-[11px] font-semibold text-red-800 leading-snug">
                  Your personal contact details and sign-in credentials will be permanently erased, and unpaid order drafts will be cancelled. Accounts with active parcels or pending refunds cannot be deleted until resolved.
                </Text>
              </View>
            </>
          ) : null}

          {step === 'otp' ? (
            <>
              <Text className="text-xs font-normal text-gray-600 mt-3 leading-relaxed">
                Enter the 6-digit verification code sent to your email address to continue.
              </Text>

              <View className="mt-4">
                <Text className="text-xs font-semibold text-gray-700 mb-1.5">
                  Email Verification Code
                </Text>
                <TextInput
                  value={otpCode}
                  onChangeText={(text) => {
                    setOtpCode(text.replace(/\D/g, '').slice(0, 6));
                    clearError();
                  }}
                  placeholder="Enter 6-digit code"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  maxLength={6}
                  editable={!isSubmitting}
                  returnKeyType="done"
                  onSubmitEditing={handleVerifyOtp}
                  className="h-11 rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 tracking-[4px]"
                  accessibilityLabel="Email Verification Code"
                />

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleSendOtp}
                  disabled={isSubmitting || resendCooldown > 0}
                  className="self-start mt-2"
                  style={{ opacity: isSubmitting || resendCooldown > 0 ? 0.5 : 1 }}
                >
                  <Text className="text-xs font-semibold text-[#2563eb]">
                    {resendCooldown > 0
                      ? `Resend code in ${resendCooldown}s`
                      : 'Resend verification code'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : null}

          {step === 'password' ? (
            <>
              <Text className="text-xs font-normal text-gray-600 mt-3 leading-relaxed">
                Email verified. Enter your current password to permanently delete your account. A confirmation email will be sent once completed.
              </Text>

              <View className="mt-4">
                <Text className="text-xs font-semibold text-gray-700 mb-1.5">
                  Current Password
                </Text>
                <TextInput
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    clearError();
                  }}
                  placeholder="Enter your password"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isSubmitting}
                  returnKeyType="done"
                  onSubmitEditing={handleConfirmDelete}
                  className="h-11 rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900"
                  accessibilityLabel="Current Password"
                />
              </View>
            </>
          ) : null}

          {/* Inline Error Feedback */}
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

          {/* Action Buttons */}
          <View className="flex-row items-center gap-3 mt-6">
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={
                step === 'warning'
                  ? handleSendOtp
                  : step === 'otp'
                    ? handleVerifyOtp
                    : handleConfirmDelete
              }
              disabled={isSubmitting}
              className="flex-1 h-12 rounded-xl bg-[#ef4444] items-center justify-center shadow-sm"
              style={{ opacity: isSubmitting ? 0.65 : 1 }}
              accessibilityLabel={
                step === 'warning'
                  ? 'Send Verification Code'
                  : step === 'otp'
                    ? 'Verify Code'
                    : 'Confirm Delete Account'
              }
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-white text-sm font-semibold tracking-wide">
                  {step === 'warning'
                    ? 'Send Code'
                    : step === 'otp'
                      ? 'Verify Code'
                      : ACTION_LABELS.deleteAccount}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleClose}
              disabled={isSubmitting}
              className="flex-1 h-12 rounded-xl bg-white border border-gray-300 items-center justify-center"
              style={{ opacity: isSubmitting ? 0.5 : 1 }}
              accessibilityLabel="Cancel Delete Account"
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
