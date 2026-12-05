import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  Keyboard,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useToast } from '../../context/ToastContext';
import { useAuthSession } from '../../context/AuthSessionContext';
import { AuthBrandHeader } from '../layout/AuthBrandHeader';
import { LoginNarrationHeader } from '../common/LoginNarrationHeader';
import { FloatingInput, type FloatingInputHandle } from '../common/FloatingInput';
import { AuthButton } from '../common/AuthButton';
import { KeyboardAwareScrollView } from '../common/KeyboardAwareScrollView';
import {
  ACTION_LABELS,
  FIELD_LABELS,
  HUB_INFO,
} from '../../constants/terminology';

export interface LoginScreenProps {
  embedded?: boolean;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ embedded = false }) => {
  const { navigateTo } = useNavigationUi();
  const { showToast } = useToast();
  const { loginCustomer } = useAuthSession();
  const { height } = useWindowDimensions();
  const isCompact = height < 700;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const passwordInputRef = useRef<FloatingInputHandle | null>(null);

  const handleSubmit = async () => {
    Keyboard.dismiss();
    setEmailError('');
    setPasswordError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Please enter your email address.');
      return;
    }
    if (!password) {
      setPasswordError('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      await loginCustomer({ email: trimmedEmail, password });
      // Clear password from state upon successful login
      setPassword('');
    } catch (err: any) {
      const rawMessage = err?.message || 'Sign in failed. Please check your credentials.';
      const status = err?.statusCode;
      const errorType = err?.error;
      const msg = rawMessage.toLowerCase();

      // Backend-authoritative error handling (Rule #9)
      if (status === 404 || errorType === 'Not Found' || msg.includes('not registered')) {
        setEmailError(rawMessage);
      } else if (status === 401 || errorType === 'Unauthorized' || msg.includes('password')) {
        setPasswordError(rawMessage);
      } else {
        showToast(rawMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleNavigateToRegister = () => {
    Keyboard.dismiss();
    navigateTo('register');
  };

  const handleForgotPassword = () => {
    Keyboard.dismiss();
    navigateTo('forgot_password');
  };

  const formContent = (
    <View>
      {/* Login Narration Header */}
      <View className="px-1.5">
        <LoginNarrationHeader
          title="Welcome!"
          subtitle={'Sign in to track deliveries, manage hub\npickups, and view your QR passes.'}
        />
      </View>

      {/* Input Fields */}
      <View>
        {/* Email Input */}
        <FloatingInput
          label={FIELD_LABELS.emailAddress}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={(val) => {
            setEmail(val);
            if (emailError) setEmailError('');
          }}
          error={emailError}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordInputRef.current?.focus()}
        />

        {/* Password Input */}
        <FloatingInput
          inputRef={passwordInputRef}
          label={FIELD_LABELS.password}
          secureTextEntry
          value={password}
          onChangeText={(val) => {
            setPassword(val);
            if (passwordError) setPasswordError('');
          }}
          error={passwordError}
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />

        {/* Utility Row: Forgot Password (right-aligned in Figma: right: 8.97%) */}
        <View className="items-end mt-1 mb-5 px-1">
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleForgotPassword}
            className="py-1"
          >
            <Text className="text-[12px] font-bold text-[#2563eb]">
              Forgot password?
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Actions Area: Sign In Button & Sign Up link placed directly below the input fields */}
      <View className="gap-3.5 mt-1">
        <AuthButton
          label={ACTION_LABELS.signIn}
          variant="primary"
          disabled={isLoading}
          onPress={handleSubmit}
          isLoading={isLoading}
        />

        {/* Don't have an account? Sign Up row */}
        <View className="flex-row items-center justify-center py-1">
          <Text className="text-[13px] font-normal text-[#64748b]">
            Don't have an account?{' '}
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleNavigateToRegister}
            className="py-1"
          >
            <Text className="text-[13px] font-bold text-[#2563eb]">
              {ACTION_LABELS.signUp}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (embedded) {
    return (
      <KeyboardAwareScrollView
        lockScrollWhenKeyboardClosed
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: '#ffffff' }}
        contentContainerStyle={{
          flexGrow: 1,
          backgroundColor: '#ffffff',
          paddingHorizontal: 16,
          paddingTop: isCompact ? 24 : 32,
          paddingBottom: isCompact ? 20 : 36,
        }}
      >
        {formContent}
      </KeyboardAwareScrollView>
    );
  }

  return (
    <View className="flex-1 bg-[#2563eb]">
      <KeyboardAwareScrollView
        lockScrollWhenKeyboardClosed
        showsVerticalScrollIndicator={false}
        style={{ backgroundColor: '#ffffff' }}
        contentContainerStyle={{ flexGrow: 1, backgroundColor: '#ffffff' }}
      >
        {/* Top Brand Header */}
        <View className="bg-[#2563eb]">
          <AuthBrandHeader
            title={HUB_INFO.brandName}
            subtitle={HUB_INFO.portalSubtitle}
          />
          <View className="bg-white rounded-t-[28px] h-7" />
        </View>

        {/* Main White Sheet with curved top transition */}
        <View
          className="flex-1 bg-white px-4"
          style={{
            paddingTop: isCompact ? 0 : 4,
            paddingBottom: isCompact ? 20 : 36,
          }}
        >
          {/* Form Content Area */}
          {formContent}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};

export default LoginScreen;
