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

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  visible,
  onClose,
}) => {
  const { deleteCustomerAccount } = useAuthSession();
  const [password, setPassword] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isActiveOrdersError, setIsActiveOrdersError] = useState<boolean>(false);

  useEffect(() => {
    if (!visible) {
      setPassword('');
      setErrorMessage(null);
      setIsActiveOrdersError(false);
      setIsDeleting(false);
    }
  }, [visible]);

  const handleClose = () => {
    if (isDeleting) return;
    onClose();
  };

  const handleConfirmDelete = async () => {
    if (isDeleting) return;

    const trimmedPassword = password.trim();
    if (!trimmedPassword) {
      setIsActiveOrdersError(false);
      setErrorMessage('Please enter your current password to confirm.');
      return;
    }

    setIsDeleting(true);
    setErrorMessage(null);
    setIsActiveOrdersError(false);

    try {
      await deleteCustomerAccount(password);
      onClose();
    } catch (err) {
      if (err instanceof V1ApiError) {
        if (err.statusCode === 409 && err.error === 'ActiveOrdersExist') {
          setIsActiveOrdersError(true);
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
      setIsDeleting(false);
    }
  };

  if (!visible) return null;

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
          {/* Modal Title (Left-aligned matching Figma modals) */}
          <Text className="text-lg font-bold text-gray-900 tracking-tight">
            Delete Account
          </Text>

          {/* Description */}
          <Text className="text-xs font-normal text-gray-600 mt-3 leading-relaxed">
            Are you sure you want to permanently delete your account? This action cannot be reversed.
          </Text>

          {/* Alert box */}
          <View className="mt-4 p-3 bg-red-50/80 border border-red-100 rounded-xl">
            <Text className="text-[11px] font-semibold text-red-800 leading-snug">
              Your personal contact details and sign-in credentials will be permanently erased, and any unpaid order drafts will be cancelled. Accounts with active parcels or pending refunds cannot be deleted until resolved.
            </Text>
          </View>

          {/* Password confirmation input */}
          <View className="mt-4">
            <Text className="text-xs font-semibold text-gray-700 mb-1.5">
              Confirm with your password
            </Text>
            <TextInput
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errorMessage) {
                  setErrorMessage(null);
                  setIsActiveOrdersError(false);
                }
              }}
              placeholder="Enter your password"
              placeholderTextColor="#94a3b8"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isDeleting}
              returnKeyType="done"
              onSubmitEditing={handleConfirmDelete}
              className="h-11 rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900"
              accessibilityLabel="Current Password"
            />
          </View>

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

          {/* Buttons Row */}
          <View className="flex-row items-center gap-3 mt-6">
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleConfirmDelete}
              disabled={isDeleting}
              className="flex-1 h-12 rounded-xl bg-[#ef4444] items-center justify-center shadow-sm"
              style={{ opacity: isDeleting ? 0.65 : 1 }}
              accessibilityLabel="Confirm Delete Account"
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-white text-sm font-semibold tracking-wide">
                  {ACTION_LABELS.deleteAccount}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleClose}
              disabled={isDeleting}
              className="flex-1 h-12 rounded-xl bg-white border border-gray-300 items-center justify-center"
              style={{ opacity: isDeleting ? 0.5 : 1 }}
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
