import React, { type ComponentRef, useCallback, useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useToast } from '../../context/ToastContext';
import { useAuthSession } from '../../context/AuthSessionContext';
import { AuthBrandHeader } from '../layout/AuthBrandHeader';
import { FormCardHeader } from '../common/FormCardHeader';
import { FloatingInput, type FloatingInputHandle } from '../common/FloatingInput';
import { AuthButton } from '../common/AuthButton';
import { ConfirmationSubmitSection } from '../common/ConfirmationSubmitSection';
import { LegalPolicyModal, type LegalPolicyTab } from '../common/LegalPolicyModal';
import { PasswordRequirements } from '../common/PasswordRequirements';
import { VerificationCodeInput } from '../common/VerificationCodeInput';
import { FieldError } from '../common/FieldError';
import { StepTransition } from '../common/StepTransition';
import type { SlideDirection } from '../common/motion';
import {
  isValidEmail,
  validateAlphaName,
  validateMiddleInitial,
  validatePassword,
  validatePhoneNumber,
} from '../../utils/authValidation';
import { authApi } from '../../services/authApi';
import { v1Storage } from '../../utils/storage';
import {
  ACTION_LABELS,
  FIELD_LABELS,
  HUB_INFO,
} from '../../constants/terminology';

const DEFAULT_RESEND_DELAY_SECONDS = 60;

export interface RegisterScreenProps {
  embedded?: boolean;
  onHeaderChange?: (header: { subtitle: string; onBack?: () => void }) => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  embedded = false,
  onHeaderChange,
}) => {
  const { navigateTo } = useNavigationUi();
  const { showToast } = useToast();
  const { registerCustomer, verifyCustomerEmail } = useAuthSession();

  const { height } = useWindowDimensions();
  const isCompact = height < 700;

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const prevStepRef = useRef<1 | 2 | 3>(1);
  const stepDirection: SlideDirection = currentStep >= prevStepRef.current ? 'forward' : 'backward';
  prevStepRef.current = currentStep;

  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const isKeyboardVisible = useRef(false);
  const lastNameInputRef = useRef<FloatingInputHandle | null>(null);
  const middleInitialInputRef = useRef<FloatingInputHandle | null>(null);
  const phoneInputRef = useRef<FloatingInputHandle | null>(null);
  const passwordInputRef = useRef<FloatingInputHandle | null>(null);
  const confirmPasswordInputRef = useRef<FloatingInputHandle | null>(null);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      isKeyboardVisible.current = true;
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      isKeyboardVisible.current = false;
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      lastNameInputRef.current?.blur();
      middleInitialInputRef.current?.blur();
      phoneInputRef.current?.blur();
      passwordInputRef.current?.blur();
      confirmPasswordInputRef.current?.blur();
      Keyboard.dismiss();
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [currentStep]);

  // Form states matching CustomerRegisterReq
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleInitial, setMiddleInitial] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationCodeError, setVerificationCodeError] = useState('');
  const [firstNameError, setFirstNameError] = useState('');
  const [lastNameError, setLastNameError] = useState('');
  const [middleInitialError, setMiddleInitialError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [activePolicyTab, setActivePolicyTab] = useState<LegalPolicyTab | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendDeadline, setResendDeadline] = useState(0);
  const [resendSeconds, setResendSeconds] = useState(0);
  const hasHydratedDraftRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    const loadDraft = async () => {
      try {
        const draft = await v1Storage.getRegistrationDraft();
        if (!isMounted || !draft) return;

        setCurrentStep(draft.currentStep);
        setFirstName(draft.firstName);
        setLastName(draft.lastName);
        setMiddleInitial(draft.middleInitial);
        setEmail(draft.email);
        setPhone(draft.phone);
        setPassword(draft.password);
        setConfirmPassword(draft.confirmPassword);
        setResendDeadline(draft.resendDeadline > Date.now() ? draft.resendDeadline : 0);
      } finally {
        if (isMounted) {
          hasHydratedDraftRef.current = true;
        }
      }
    };
    loadDraft();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hasHydratedDraftRef.current) return;

    const isEmpty =
      currentStep === 1 &&
      !firstName &&
      !lastName &&
      !middleInitial &&
      !email &&
      !phone &&
      !password &&
      !confirmPassword &&
      resendDeadline === 0;

    if (isEmpty) {
      void v1Storage.clearRegistrationDraft();
      return;
    }

    void v1Storage.setRegistrationDraft({
      currentStep,
      firstName,
      lastName,
      middleInitial,
      email,
      phone,
      password,
      confirmPassword,
      resendDeadline,
    });
  }, [
    currentStep,
    firstName,
    lastName,
    middleInitial,
    email,
    phone,
    password,
    confirmPassword,
    resendDeadline,
  ]);

  useEffect(() => {
    if (currentStep !== 3 || resendDeadline === 0) return;

    const update = () => {
      const seconds = Math.max(0, Math.ceil((resendDeadline - Date.now()) / 1000));
      setResendSeconds(seconds);
      if (seconds === 0) setResendDeadline(0);
    };
    const interval = setInterval(update, 1000);
    update();
    return () => clearInterval(interval);
  }, [currentStep, resendDeadline]);

  const startResendCooldown = (retryAfterSeconds?: number) => {
    const delaySeconds =
      typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0
        ? retryAfterSeconds
        : DEFAULT_RESEND_DELAY_SECONDS;
    setResendSeconds(delaySeconds);
    setResendDeadline(Date.now() + delaySeconds * 1000);
  };

  const validateStep1Fields = () => {
    const firstNameResult = validateAlphaName(firstName, FIELD_LABELS.firstName);
    const lastNameResult = validateAlphaName(lastName, FIELD_LABELS.lastName);
    const middleInitialResult = validateMiddleInitial(middleInitial);

    setFirstNameError(firstNameResult.ok ? '' : firstNameResult.error);
    setLastNameError(lastNameResult.ok ? '' : lastNameResult.error);
    setMiddleInitialError(middleInitialResult.ok ? '' : middleInitialResult.error);

    if (!firstNameResult.ok || !lastNameResult.ok || !middleInitialResult.ok) {
      const firstError =
        (!firstNameResult.ok && firstNameResult.error) ||
        (!lastNameResult.ok && lastNameResult.error) ||
        (!middleInitialResult.ok && middleInitialResult.error) ||
        'Please check your personal details.';
      return { ok: false as const, firstError };
    }

    return {
      ok: true as const,
      values: {
        firstName: firstNameResult.value,
        lastName: lastNameResult.value,
        middleInitial: middleInitialResult.value ?? undefined,
      },
    };
  };

  const handleNextStep = () => {
    Keyboard.dismiss();
    const step1Result = validateStep1Fields();
    if (!step1Result.ok) {
      showToast(step1Result.firstError);
      return;
    }
    setCurrentStep(2);
  };

  const validateStep2Fields = () => {
    Keyboard.dismiss();
    const step1Result = validateStep1Fields();
    if (!step1Result.ok) {
      setCurrentStep(1);
      showToast(step1Result.firstError);
      return false;
    }

    const emailValid = isValidEmail(email);
    const phoneResult = validatePhoneNumber(phone);
    const passwordResult = validatePassword(password);
    const confirmMatches = Boolean(
      passwordResult.ok && confirmPassword.length > 0 && confirmPassword === password
    );

    const nextEmailError = emailValid ? '' : 'Please enter a valid email address.';
    const nextPhoneError = phoneResult.ok ? '' : phoneResult.error;
    const nextPasswordError = passwordResult.ok ? '' : passwordResult.error;
    const nextConfirmPasswordError = confirmMatches ? '' : 'Passwords do not match.';

    setEmailError(nextEmailError);
    setPhoneError(nextPhoneError);
    setPasswordError(nextPasswordError);
    setConfirmPasswordError(nextConfirmPasswordError);

    if (nextEmailError || nextPhoneError || nextPasswordError || nextConfirmPasswordError) {
      showToast(
        nextEmailError || nextPhoneError || nextPasswordError || nextConfirmPasswordError
      );
      return false;
    }

    return true;
  };

  const handleAccountNext = async () => {
    Keyboard.dismiss();
    if (isLoading) return;

    const step1Result = validateStep1Fields();
    if (!step1Result.ok) {
      setCurrentStep(1);
      showToast(step1Result.firstError);
      return;
    }

    const phoneResult = validatePhoneNumber(phone);
    const passwordResult = validatePassword(password);
    if (!phoneResult.ok || !passwordResult.ok) return;

    setIsLoading(true);
    try {
      const res = await registerCustomer({
        email: email.trim(),
        password: passwordResult.value,
        firstName: step1Result.values.firstName,
        lastName: step1Result.values.lastName,
        middleInitial: step1Result.values.middleInitial,
        phoneNumber: phoneResult.value,
      });

      if (res.emailVerificationRequired) {
        setVerificationCode('');
        setVerificationCodeError('');
        if (res.verificationEmailSent !== false) {
          startResendCooldown(res.retryAfterSeconds);
        } else {
          setResendDeadline(0);
          setResendSeconds(0);
        }
        setCurrentStep(3);
      }
    } catch (err: any) {
      const statusCode = err?.statusCode;
      const message = err?.message || 'Registration failed. Please try again.';
      const isPendingVerification = err?.error === 'EmailPendingVerification';
      const isConflict =
        statusCode === 409 ||
        err?.error === 'Conflict' ||
        message.toLowerCase().includes('already exists');

      if (isPendingVerification) {
        setVerificationCode('');
        setVerificationCodeError('');
        setResendDeadline(0);
        setResendSeconds(0);
        showToast(message);
        setCurrentStep(3);
      } else if (isConflict) {
        setEmailError(message);
        setCurrentStep(2);
      } else {
        showToast(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToLogin = useCallback(() => {
    Keyboard.dismiss();
    setCurrentStep(1);
    setFirstName('');
    setLastName('');
    setMiddleInitial('');
    setEmail('');
    setPhone('');
    setPassword('');
    setConfirmPassword('');
    setVerificationCode('');
    setVerificationCodeError('');
    setFirstNameError('');
    setLastNameError('');
    setMiddleInitialError('');
    setEmailError('');
    setPhoneError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setResendDeadline(0);
    setResendSeconds(0);
    void v1Storage.clearRegistrationDraft();
    navigateTo('login');
  }, [navigateTo]);

  const handleVerifyCode = async () => {
    Keyboard.dismiss();
    if (isLoading) return;
    if (verificationCode.length !== 6) {
      setVerificationCodeError('Enter the 6-digit verification code.');
      return;
    }

    setVerificationCodeError('');
    setIsLoading(true);
    try {
      await verifyCustomerEmail({
        email: email.trim(),
        code: verificationCode.trim(),
      });
    } catch (err: any) {
      const message = err?.message || 'Invalid or expired verification code.';
      setVerificationCodeError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (isLoading || isResending || resendSeconds > 0) return;

    setIsResending(true);
    try {
      const res = await authApi.sendEmailVerification({ email: email.trim() });
      setVerificationCode('');
      setVerificationCodeError('');
      startResendCooldown(res.retryAfterSeconds);
      showToast(res.statusMessage || 'Verification code sent.');
    } catch (err: any) {
      showToast(err?.message || 'Unable to resend verification code.');
    } finally {
      setIsResending(false);
    }
  };

  const headerSubtitle =
    currentStep === 1
      ? 'Create your account'
      : currentStep === 2
        ? 'Almost there — secure your account'
        : 'Verify your email';

  const handleHeaderBack = useCallback(() => {
    if (currentStep === 1) {
      handleBackToLogin();
    } else {
      Keyboard.dismiss();
      setCurrentStep(currentStep === 3 ? 2 : 1);
    }
  }, [currentStep, handleBackToLogin]);

  useEffect(() => {
    if (!onHeaderChange) return;
    onHeaderChange({
      subtitle: headerSubtitle,
      onBack: handleHeaderBack,
    });
  }, [headerSubtitle, handleHeaderBack, onHeaderChange]);

  const sheetBody = (
    <>
      {/* Breadcrumb / Step Header (fades in place, does not swipe) */}
              <FormCardHeader
                step={currentStep}
                totalSteps={4}
                title={
                  currentStep === 1
                    ? 'Personal Details'
                    : currentStep === 2
                      ? 'Account & Security'
                      : 'Verify your email'
                }
                subtitle={
                  currentStep === 1 ? (
                    'Enter your name for deliveries'
                  ) : currentStep === 2 ? (
                    'Set up your login credentials and contact info'
                  ) : (
                    <>Enter the 6-digit code for <Text className="font-bold text-[#1e293b]">{email.trim()}</Text>.</>
                  )
                }
              />

              {/* Form content + Action buttons slide together */}
              <StepTransition stepKey={currentStep} direction={stepDirection}>
                {currentStep === 1 ? (
                  /* STEP 1: Personal Details */
                  <View key="personal-details">

                    <FloatingInput
                      label={FIELD_LABELS.firstName}
                      value={firstName}
                      onChangeText={(val) => {
                        setFirstName(val);
                        if (firstNameError) {
                          const res = validateAlphaName(val, FIELD_LABELS.firstName);
                          setFirstNameError(res.ok ? '' : res.error);
                        }
                      }}
                      onBlur={() => {
                        if (firstName.trim().length > 0) {
                          const res = validateAlphaName(firstName, FIELD_LABELS.firstName);
                          setFirstNameError(res.ok ? '' : res.error);
                        }
                      }}
                      error={firstNameError}
                      autoCapitalize="words"
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => lastNameInputRef.current?.focus()}
                    />

                    <FloatingInput
                      inputRef={lastNameInputRef}
                      label={FIELD_LABELS.lastName}
                      value={lastName}
                      onChangeText={(val) => {
                        setLastName(val);
                        if (lastNameError) {
                          const res = validateAlphaName(val, FIELD_LABELS.lastName);
                          setLastNameError(res.ok ? '' : res.error);
                        }
                      }}
                      onBlur={() => {
                        if (lastName.trim().length > 0) {
                          const res = validateAlphaName(lastName, FIELD_LABELS.lastName);
                          setLastNameError(res.ok ? '' : res.error);
                        }
                      }}
                      error={lastNameError}
                      autoCapitalize="words"
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => middleInitialInputRef.current?.focus()}
                    />

                    <FloatingInput
                      inputRef={middleInitialInputRef}
                      label={FIELD_LABELS.middleInitialOptional}
                      value={middleInitial}
                      onChangeText={(val) => {
                        setMiddleInitial(val);
                        const res = validateMiddleInitial(val);
                        setMiddleInitialError(res.ok ? '' : res.error);
                      }}
                      error={middleInitialError}
                      maxLength={4}
                      autoCapitalize="characters"
                      returnKeyType="done"
                      onSubmitEditing={Keyboard.dismiss}
                    />
                  </View>
                ) : currentStep === 2 ? (
                  /* STEP 2: Account & Security */
                  <View key="account-security">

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
                      onSubmitEditing={() => phoneInputRef.current?.focus()}
                    />

                    <FloatingInput
                      inputRef={phoneInputRef}
                      label={FIELD_LABELS.phoneNumber}
                      keyboardType="phone-pad"
                      value={phone}
                      onChangeText={(val) => {
                        setPhone(val);
                        if (phoneError) {
                          const res = validatePhoneNumber(val);
                          setPhoneError(res.ok ? '' : res.error);
                        }
                      }}
                      onBlur={() => {
                        if (phone.trim().length > 0) {
                          const res = validatePhoneNumber(phone);
                          setPhoneError(res.ok ? '' : res.error);
                        }
                      }}
                      error={phoneError}
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => passwordInputRef.current?.focus()}
                    />

                    <FloatingInput
                      inputRef={passwordInputRef}
                      label={FIELD_LABELS.password}
                      value={password}
                      onChangeText={(val) => {
                        setPassword(val);
                        if (passwordError) setPasswordError('');
                      }}
                      onFocus={() => {
                        const delay = isKeyboardVisible.current ? 100 : 300;
                        setTimeout(() => scrollRef.current?.scrollTo({ y: 120, animated: true }), delay);
                      }}
                      secureTextEntry
                      error={passwordError}
                      returnKeyType="next"
                      submitBehavior="submit"
                      onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
                    />

                    <PasswordRequirements password={password} />

                    <FloatingInput
                      inputRef={confirmPasswordInputRef}
                      label={FIELD_LABELS.confirmPassword}
                      value={confirmPassword}
                      onChangeText={(val) => {
                        setConfirmPassword(val);
                        if (confirmPasswordError) setConfirmPasswordError('');
                      }}
                      onFocus={() => {
                        const delay = isKeyboardVisible.current ? 100 : 300;
                        setTimeout(() => scrollRef.current?.scrollTo({ y: 200, animated: true }), delay);
                      }}
                      secureTextEntry
                      error={confirmPasswordError}
                      returnKeyType="done"
                      onSubmitEditing={Keyboard.dismiss}
                    />

                    <Text
                      className="font-normal text-[#94a3b8] px-1"
                      style={{
                        fontSize: isCompact ? 10 : 11,
                        marginTop: 2,
                      }}
                    >
                      At least 8 characters with uppercase, lowercase, number & symbol.
                    </Text>
                  </View>
                ) : (
                  <View key="email-verification">
                    <View className="mt-4 mb-4">
                      <VerificationCodeInput
                        autoFocus
                        value={verificationCode}
                        onChangeText={(value) => {
                          setVerificationCode(value);
                          setVerificationCodeError('');
                        }}
                        length={6}
                        onSubmit={handleVerifyCode}
                      />
                      {verificationCodeError ? <FieldError message={verificationCodeError} /> : null}
                    </View>
                  </View>
                )}

                {/* Action buttons */}
              <View className="gap-3.5 mt-1">
                {currentStep === 1 ? (
                  <>
                    <AuthButton
                      label="Next"
                      variant="primary"
                      onPress={handleNextStep}
                      showArrow
                    />
                    <AuthButton
                      label={ACTION_LABELS.backToSignIn}
                      variant="secondary"
                      onPress={handleBackToLogin}
                    />
                  </>
                ) : currentStep === 2 ? (
                  <>
                    <ConfirmationSubmitSection
                      title={
                        <>
                          I agree to the{' '}
                          <Text
                            className="text-[#215cd4] underline"
                            onPress={() => setActivePolicyTab('terms')}
                          >
                            Terms & Conditions
                          </Text>
                          {' '}and{' '}
                          <Text
                            className="text-[#215cd4] underline"
                            onPress={() => setActivePolicyTab('privacy')}
                          >
                            Privacy Policy
                          </Text>
                        </>
                      }
                      buttonLabel="Next"
                      errorMessage="Please agree to the Terms & Conditions and Privacy Policy to continue."
                      isChecked={acceptedPolicies}
                      onCheckedChange={setAcceptedPolicies}
                      onValidate={validateStep2Fields}
                      onSubmit={handleAccountNext}
                      isLoading={isLoading}
                      validateBeforeCheck
                    />
                    <AuthButton
                      label="Back"
                      variant="secondary"
                      onPress={() => { Keyboard.dismiss(); setCurrentStep(1); }}
                    />
                  </>
                ) : (
                  <>
                    <AuthButton
                      label={ACTION_LABELS.verifyCode}
                      onPress={handleVerifyCode}
                      isLoading={isLoading}
                    />
                    <Text className="text-center text-[#64748b] text-xs">
                      Didn&apos;t receive a code?{' '}
                      <Text
                        accessibilityRole="button"
                        className={`font-bold ${resendSeconds > 0 || isResending ? 'text-[#94a3b8]' : 'text-[#2563eb]'}`}
                        onPress={handleResendCode}
                      >
                        {isResending
                          ? 'Sending...'
                          : resendSeconds > 0
                            ? `Resend in ${resendSeconds}s`
                            : ACTION_LABELS.resendCode}
                      </Text>
                    </Text>
                  </>
                )}
              </View>
              </StepTransition>
    </>
  );

  const policyModal = (
    <LegalPolicyModal
      visible={activePolicyTab !== null}
      activeTab={activePolicyTab ?? 'terms'}
      onChangeTab={setActivePolicyTab}
      onClose={() => setActivePolicyTab(null)}
    />
  );

  if (embedded) {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          style={{ flex: 1, backgroundColor: '#ffffff' }}
          contentContainerStyle={{
            flexGrow: 1,
            backgroundColor: '#ffffff',
            paddingHorizontal: 16,
            paddingTop: isCompact ? 24 : 32,
            paddingBottom: isCompact ? 20 : 36,
          }}
        >
          {sheetBody}
        </ScrollView>
        {policyModal}
      </KeyboardAvoidingView>
    );
  }

  return (
    <View className="flex-1 bg-[#2563eb]">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          style={{ flex: 1, backgroundColor: '#ffffff' }}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24, backgroundColor: '#ffffff' }}
        >
          {/* Header */}
          <View className="bg-[#2563eb]">
            <AuthBrandHeader
              title={HUB_INFO.brandName}
              subtitle={headerSubtitle}
              onBack={handleHeaderBack}
            />
            <View className="bg-white rounded-t-[28px] h-7" />
          </View>

          {/* Main sheet with curved top transition (locked at rest, scrolls when keyboard opens) */}
          <View
            className="flex-1 bg-white px-4"
            style={{
              paddingTop: isCompact ? 0 : 4,
              paddingBottom: isCompact ? 20 : 36,
            }}
          >
            {sheetBody}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {policyModal}
    </View>
  );
};

export default RegisterScreen;
