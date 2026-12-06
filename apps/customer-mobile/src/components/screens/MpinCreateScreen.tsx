import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, SlideInRight } from 'react-native-reanimated';
import { MOTION_DURATION, MOTION_EASING } from '../common/motion';
import { useAuthSession } from '../../context/AuthSessionContext';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useToast } from '../../context/ToastContext';
import { V1ApiError } from '../../services/apiClient';
import { AuthButton } from '../common/AuthButton';
import { AccountCard } from '../common/AccountCard';
import { FieldError } from '../common/FieldError';
import { MpinDots, MPIN_LENGTH } from '../common/MpinDots';
import { NumericKeypad } from '../common/NumericKeypad';
import { SuccessBadge } from '../common/SuccessBadge';
import { StepTransition } from '../common/StepTransition';
import { AuthSheetLayout } from '../layout/AuthSheetLayout';

export function MpinCreateScreen() {
  const { activeScreen, resetNavigationTo } = useNavigationUi();
  const { showToast } = useToast();
  const { customer, preAuthToken, createCustomerMpin } = useAuthSession();
  const [newPin, setNewPin] = useState('');
  const [entry, setEntry] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const savingRef = useRef(false);
  const isConfirming = newPin.length === MPIN_LENGTH;

  const editEntry = (value: string) => {
    if (savingRef.current) return;
    setEntry(value);
    setError('');
  };

  const restart = useCallback(() => {
    if (savingRef.current) return;
    setNewPin('');
    setEntry('');
    setError('');
  }, []);

  const goHome = useCallback(() => resetNavigationTo('home'), [resetNavigationTo]);
  const handleBack = useCallback(() => {
    if (savingRef.current) return;
    if (isComplete) goHome();
    else if (isConfirming) restart();
    else resetNavigationTo('login');
  }, [goHome, isComplete, isConfirming, resetNavigationTo, restart]);

  useLayoutEffect(() => {
    if (activeScreen !== 'mpin_create') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, [activeScreen, handleBack]);

  const saveMpin = async (pin: string) => {
    savingRef.current = true;
    setIsSaving(true);

    try {
      await createCustomerMpin(pin);
      setEntry('');
      setNewPin('');
      setIsComplete(true);
    } catch (err) {
      const message = err instanceof Error && err.message
        ? err.message
        : 'Failed to create MPIN. Please try again.';

      if (
        err instanceof V1ApiError &&
        (err.statusCode === 401 || err.statusCode === 409 ||
          err.error === 'Unauthorized' || err.error === 'Conflict')
      ) {
        showToast(message);
        resetNavigationTo('login');
      } else {
        setEntry('');
        setError(message);
      }
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const pressDigit = (digit: string) => {
    if (savingRef.current || entry.length >= MPIN_LENGTH) return;

    const next = entry + digit;
    setError('');

    if (next.length < MPIN_LENGTH) {
      setEntry(next);
    } else if (!isConfirming) {
      setNewPin(next);
      setEntry('');
    } else if (next === newPin) {
      if (preAuthToken) {
        setEntry(next);
        void saveMpin(next);
      } else {
        setEntry('');
        setNewPin('');
        setIsComplete(true);
      }
    } else {
      setEntry('');
      setError('MPINs do not match. Try again.');
    }
  };

  if (isComplete) {
    const successSlideIn = SlideInRight.duration(MOTION_DURATION.stepSlide).easing(MOTION_EASING.gcash);
    const copyFadeIn = FadeIn.duration(200).delay(60);

    return (
      <AuthSheetLayout sheetStyle={styles.sheet}>
        <Animated.View entering={successSlideIn}>
          <View style={styles.successContent}>
            <SuccessBadge />
            <Animated.View entering={copyFadeIn}>
              <Text accessibilityRole="header" style={styles.successTitle}>You&apos;re all set!</Text>
              <Text style={styles.successDescription}>
                {'Your account and 4-digit MPIN are ready.\nStart tracking orders and hub pickups now.'}
              </Text>
            </Animated.View>
          </View>
          <Animated.View entering={copyFadeIn} style={styles.successAction}>
            <AuthButton label="Continue" onPress={goHome} />
          </Animated.View>
        </Animated.View>
      </AuthSheetLayout>
    );
  }

  return (
    <AuthSheetLayout
      onBack={isSaving ? undefined : handleBack}
      sheetStyle={[styles.sheet, styles.entrySheet]}
    >
      <View style={styles.entryContent}>
        <AccountCard
          email={customer?.email || '—'}
          rightSlot={<Text style={styles.step}>STEP 4 OF 4</Text>}
        />

        <StepTransition
          stepKey={isConfirming ? 'confirm' : 'create'}
          direction={isConfirming ? 'forward' : 'backward'}
        >
          <Text accessibilityRole="header" style={styles.title}>
            {isConfirming ? 'Confirm your 4-digit MPIN' : 'Set up your 4-digit MPIN'}
          </Text>
          <Text style={styles.subtitle}>
            {isConfirming
              ? 'Re-enter your MPIN to finish setting up.'
              : 'Secures your parcel claims and quick sign-ins.'}
          </Text>

          <MpinDots filledCount={entry.length} style={styles.dots} />
        </StepTransition>
        <View style={styles.feedback}>
          {isSaving ? (
            <ActivityIndicator accessibilityLabel="Saving MPIN" size="small" color="#2563eb" />
          ) : error ? (
            <FieldError message={error} />
          ) : null}
        </View>
        <NumericKeypad
          onPressDigit={pressDigit}
          onPressBackspace={() => editEntry(entry.slice(0, -1))}
          onPressClear={() => editEntry('')}
          disabled={isSaving}
          style={styles.keypad}
        />
      </View>

      {isConfirming && (
        <View style={styles.restartAction}>
          <Pressable accessibilityRole="button" onPress={restart} disabled={isSaving} style={styles.restartButton}>
            <Text style={[styles.restartLabel, isSaving && styles.savingLabel]}>Re-enter New MPIN</Text>
          </Pressable>
        </View>
      )}
    </AuthSheetLayout>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: 24 },
  entrySheet: { backgroundColor: '#f8fafc', paddingBottom: 16 },
  entryContent: { paddingTop: 20 },
  step: { color: '#2563eb', fontFamily: 'GoogleSans-Bold', fontSize: 11 },
  title: {
    marginTop: 20, textAlign: 'center', color: '#0f172a',
    fontFamily: 'GoogleSans-Bold', fontSize: 20, lineHeight: 25,
  },
  subtitle: {
    marginTop: 2, textAlign: 'center', color: '#64748b',
    fontFamily: 'GoogleSans-Regular', fontSize: 13, lineHeight: 18,
  },
  dots: { marginTop: 22 },
  feedback: { minHeight: 38, alignItems: 'center', justifyContent: 'center', paddingRight: 4 },
  keypad: { maxWidth: 264 },
  restartAction: { marginTop: 'auto', paddingTop: 20, alignItems: 'center' },
  restartButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  restartLabel: { color: '#2563eb', fontFamily: 'GoogleSans-Bold', fontSize: 13.5 },
  savingLabel: { color: '#64748b' },
  successContent: { alignItems: 'center', paddingTop: 82 },
  successTitle: {
    marginTop: 16, textAlign: 'center', color: '#0f172a',
    fontFamily: 'GoogleSans-Bold', fontSize: 22, lineHeight: 28,
  },
  successDescription: {
    marginTop: 6, textAlign: 'center', color: '#64748b',
    fontFamily: 'GoogleSans-Regular', fontSize: 13.5, lineHeight: 19,
  },
  successAction: { marginTop: 40 },
});

export default MpinCreateScreen;
