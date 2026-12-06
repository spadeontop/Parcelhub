import { useCallback, useLayoutEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInRight } from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING } from '../common/motion';
import { StepTransition } from '../common/StepTransition';
import { FieldError } from '../common/FieldError';
import { AccountCard } from '../common/AccountCard';
import { MpinDots, MPIN_LENGTH } from '../common/MpinDots';
import { NumericKeypad } from '../common/NumericKeypad';
import { useAuthSession } from '../../context/AuthSessionContext';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { authApi } from '../../services/authApi';
import type { MPIN } from '../../types/api';
import { AuthSheetLayout } from '../layout/AuthSheetLayout';
import { RecoveryFlow, type RecoveryCopy } from './RecoveryFlow';
import { ACTION_LABELS } from '../../constants/terminology';

const copy: RecoveryCopy = {
  title: 'Reset MPIN',
  subtitle: 'Enter your registered email to verify your account and set a new MPIN.',
  sendLabel: ACTION_LABELS.sendCode,
  rememberPrompt: 'Remember your MPIN?',
  exitLabel: 'Enter MPIN',
  verifyTitle: 'Verify your email',
  codePrompt: 'Enter the 6-digit code sent to',
  changeEmailLabel: 'Use a different email',
  successTitle: 'MPIN Updated',
  successDescription: 'Your new 4-digit MPIN is active.\nUse it to confirm pickups and sign in faster.',
  doneLabel: 'Continue',
};

export function MpinRecoveryScreen({
  onExit,
  onDone,
}: {
  onExit: () => void;
  onDone?: () => void;
}) {
  const { resetNavigationTo } = useNavigationUi();
  const cancelReset = useCallback(() => resetNavigationTo('login'), [resetNavigationTo]);

  return (
    <RecoveryFlow
      copy={copy}
      onExit={onExit}
      onDone={onDone}
      onRequestCode={(email) => authApi.forgotMpin({ email })}
      onVerifyCode={(email, code) => authApi.verifyMpinResetOtp({ email, code })}
      renderReset={({ email, resetToken, onComplete }) => (
        <MpinResetStep
          email={email}
          resetToken={resetToken}
          onComplete={onComplete}
          onCancel={cancelReset}
        />
      )}
    />
  );
}

interface MpinResetStepProps {
  email: string;
  resetToken: string;
  onComplete: () => void;
  onCancel: () => void;
}

function MpinResetStep({ email, resetToken, onComplete, onCancel }: MpinResetStepProps) {
  const { resetCustomerMpin } = useAuthSession();
  const [newPin, setNewPin] = useState('');
  const [entry, setEntry] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isConfirming = newPin.length === MPIN_LENGTH;

  const resetEntry = useCallback(() => {
    setNewPin('');
    setEntry('');
    setErrorMessage(null);
  }, []);

  const handleBack = useCallback(() => {
    if (isSubmitting) return;
    if (isConfirming) resetEntry();
    else onCancel();
  }, [isSubmitting, isConfirming, resetEntry, onCancel]);

  useLayoutEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, [handleBack]);

  const pressDigit = async (digit: string) => {
    if (isSubmitting) return;
    const next = entry + digit;
    setErrorMessage(null);

    if (next.length < MPIN_LENGTH) {
      setEntry(next);
      return;
    }

    setEntry('');
    if (!isConfirming) {
      setNewPin(next);
      return;
    }

    if (next !== newPin) {
      setErrorMessage('MPINs do not match. Try again.');
      return;
    }

    setIsSubmitting(true);
    try {
      await resetCustomerMpin({ resetToken, newMpin: next as MPIN });
      onComplete();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to reset MPIN. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const editEntry = (value: string) => {
    if (isSubmitting) return;
    setEntry(value);
    setErrorMessage(null);
  };

  const stepSlideIn = SlideInRight.duration(MOTION_DURATION.stepSlide).easing(MOTION_EASING.gcash);

  return (
    <AuthSheetLayout onBack={isSubmitting ? undefined : handleBack}>
      <Animated.View entering={stepSlideIn} style={styles.content}>
        <AccountCard
          email={email}
          rightSlot={<Text style={styles.step}>STEP 3 OF 3</Text>}
        />
        <StepTransition
          stepKey={isConfirming ? 'confirm' : 'create'}
          direction={isConfirming ? 'forward' : 'backward'}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {isConfirming ? 'Confirm your 4-digit MPIN' : 'Create new 4-digit MPIN'}
          </Text>
          <Text style={styles.subtitle}>
            {isConfirming ? 'Re-enter your new MPIN to save changes.' : 'Avoid sequential numbers like 1234.'}
          </Text>
          <MpinDots filledCount={entry.length} style={styles.dots} />
        </StepTransition>
        {isSubmitting && <ActivityIndicator color="#2563eb" size="small" style={styles.loader} />}
        {errorMessage && (
          <View style={styles.error}>
            <FieldError message={errorMessage} />
          </View>
        )}
        <NumericKeypad
          disabled={isSubmitting}
          onPressDigit={pressDigit}
          onPressBackspace={() => editEntry(entry.slice(0, -1))}
          onPressClear={() => editEntry('')}
          style={styles.keypad}
        />
        <Text
          accessibilityRole="button"
          style={styles.link}
          onPress={isSubmitting ? undefined : handleBack}
        >
          {isConfirming ? 'Re-enter New MPIN' : 'Cancel Reset'}
        </Text>
      </Animated.View>
    </AuthSheetLayout>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 20 },
  step: { color: '#2563eb', fontFamily: 'GoogleSans-Bold', fontSize: 11 },
  title: { marginTop: 20, textAlign: 'center', color: '#0f172a', fontFamily: 'GoogleSans-Bold', fontSize: 20 },
  subtitle: { textAlign: 'center', color: '#64748b', fontFamily: 'GoogleSans-Regular', fontSize: 13 },
  dots: { marginVertical: 22 },
  loader: { marginBottom: 8 },
  error: { alignItems: 'center', paddingRight: 4 },
  keypad: { marginTop: 12 },
  link: { alignSelf: 'center', padding: 12, marginTop: 20, color: '#2563eb', fontFamily: 'GoogleSans-Bold' },
});
