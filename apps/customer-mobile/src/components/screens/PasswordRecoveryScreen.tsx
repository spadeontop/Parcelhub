import { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, { SlideInRight } from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING } from '../common/motion';
import { AuthButton } from '../common/AuthButton';
import { FloatingInput, type FloatingInputHandle } from '../common/FloatingInput';
import { FormCardHeader } from '../common/FormCardHeader';
import { PasswordRequirements } from '../common/PasswordRequirements';
import { getPasswordRequirements } from '../../utils/authValidation';
import { authApi } from '../../services/authApi';
import { AuthSheetLayout } from '../layout/AuthSheetLayout';
import { RecoveryFlow, type RecoveryCopy } from './RecoveryFlow';
import { ACTION_LABELS, FIELD_LABELS } from '../../constants/terminology';

const copy: RecoveryCopy = {
  title: 'Reset Password',
  subtitle: 'Enter your registered email to receive a 6-digit verification code.',
  sendLabel: ACTION_LABELS.sendCode,
  rememberPrompt: 'Remember your password?',
  exitLabel: ACTION_LABELS.signIn,
  verifyTitle: 'Verify your email',
  codePrompt: 'We sent a 6-digit code to',
  changeEmailLabel: 'Use a different email',
  successTitle: 'Password Updated',
  successDescription: 'Your password has been reset successfully.\nYou can now sign in with your new password.',
  doneLabel: ACTION_LABELS.backToSignIn,
};

export function PasswordRecoveryScreen({ onSignIn }: { onSignIn: () => void }) {
  return (
    <RecoveryFlow
      copy={copy}
      onExit={onSignIn}
      onRequestCode={(email) => authApi.forgotPassword({ email })}
      onVerifyCode={(email, code) => authApi.verifyPasswordResetOtp({ email, code })}
      renderReset={(actions) => <PasswordStep {...actions} />}
    />
  );
}

function PasswordStep({
  resetToken,
  onBack,
  onComplete,
}: {
  resetToken: string;
  onBack: () => void;
  onComplete: () => void;
}) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const confirmationInputRef = useRef<FloatingInputHandle | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<{ field: 'password' | 'confirmation'; message: string } | null>(null);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);

  const updatePassword = async () => {
    if (isSubmitting) return;
    if (!Object.values(getPasswordRequirements(password)).every(Boolean)) {
      setError({ field: 'password', message: 'Use at least 8 characters with uppercase and lowercase letters, a number, and a symbol.' });
      return;
    }
    if (password !== confirmation) {
      setError({ field: 'confirmation', message: 'Passwords do not match.' });
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await authApi.resetPassword({ resetToken, newPassword: password });
      onComplete();
    } catch (err) {
      setError({
        field: 'confirmation',
        message: err instanceof Error ? err.message : 'Unable to update password. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepSlideIn = SlideInRight.duration(MOTION_DURATION.stepSlide).easing(MOTION_EASING.gcash);

  return (
    <AuthSheetLayout onBack={onBack}>
      <View style={styles.form}>
        <FormCardHeader
          step={3}
          totalSteps={3}
          title="Create new password"
          subtitle="Choose a strong password for your account."
        />
        <Animated.View entering={stepSlideIn}>
          <View style={styles.passwordFields}>
            <FloatingInput
              label={FIELD_LABELS.newPassword}
              accessibilityLabel={FIELD_LABELS.newPassword}
              autoCapitalize="none"
              autoCorrect={false}
              error={error?.field === 'password' ? error.message : undefined}
              containerStyle={styles.field}
              isPassword
              value={password}
              onChangeText={(value) => { setPassword(value); setError(null); }}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => confirmationInputRef.current?.focus()}
            />
            <PasswordRequirements password={password} />
            <FloatingInput
              inputRef={confirmationInputRef}
              label={FIELD_LABELS.confirmNewPassword}
              accessibilityLabel={FIELD_LABELS.confirmNewPassword}
              autoCapitalize="none"
              autoCorrect={false}
              error={error?.field === 'confirmation' ? error.message : undefined}
              containerStyle={styles.field}
              isPassword
              value={confirmation}
              onChangeText={(value) => { setConfirmation(value); setError(null); }}
              onSubmitEditing={updatePassword}
              returnKeyType="done"
            />
          </View>
          <View style={styles.passwordAction}>
            <AuthButton label="Update Password" onPress={updatePassword} isLoading={isSubmitting} />
          </View>
        </Animated.View>
      </View>
    </AuthSheetLayout>
  );
}

const styles = StyleSheet.create({
  form: { paddingTop: 20 },
  field: { marginBottom: 0 },
  passwordFields: { marginTop: 4, gap: 14 },
  passwordAction: { marginTop: 16 },
});
