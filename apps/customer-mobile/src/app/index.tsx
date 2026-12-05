import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigationUi } from '../context/NavigationAndUiContext';
import { ScreenTransition, type ScreenTransitionMode } from '../components/common/ScreenTransition';
import type { SlideDirection } from '../components/common/motion';
import { HomeScreen } from '../components/screens/HomeScreen';
import { CreateOrderScreen } from '../components/screens/CreateOrderScreen';
import { ConfirmOrderScreen } from '../components/screens/ConfirmOrderScreen';
import { PaymentVerificationScreen } from '../components/screens/PaymentVerificationScreen';
import { QrScreen } from '../components/screens/QrScreen';
import { OrderDetailsScreen } from '../components/screens/OrderDetailsScreen';
import { TransactionsScreen } from '../components/screens/TransactionsScreen';
import { NotificationsScreen } from '../components/screens/NotificationsScreen';
import { LoginScreen } from '../components/screens/LoginScreen';
import { PasswordRecoveryScreen } from '../components/screens/PasswordRecoveryScreen';
import { RegisterScreen } from '../components/screens/RegisterScreen';
import { MpinLoginScreen } from '../components/screens/MpinLoginScreen';
import { MpinRecoveryScreen } from '../components/screens/MpinRecoveryScreen';
import { MpinCreateScreen } from '../components/screens/MpinCreateScreen';
import { ProfileScreen } from '../components/screens/ProfileScreen';
import { FaqScreen } from '../components/screens/FaqScreen';

const ORDER_STEP_INDEX: Partial<Record<string, number>> = {
  create_order: 0,
  confirm_order: 1,
  payment_verification: 2,
};

const TAB_SCREENS = new Set(['home', 'transactions', 'notifications', 'profile']);
const AUTH_ROOT_SCREENS = new Set(['login', 'mpin_login']);
const AUTH_SUB_SCREENS = new Set(['register', 'forgot_password', 'mpin_recovery', 'mpin_create']);
const SHEET_SCREENS = new Set([
  'create_order',
  'confirm_order',
  'payment_verification',
  'order_details',
  'qr_screen',
  'faq',
]);

export default function IndexPage() {
  const { activeScreen, goBack, resetNavigationTo } = useNavigationUi();
  const prevScreenRef = useRef<string>(activeScreen);
  const lastTabScreenRef = useRef<string>('home');

  const prevScreen = prevScreenRef.current;
  if (TAB_SCREENS.has(activeScreen)) {
    lastTabScreenRef.current = activeScreen;
  }

  const prevStep = ORDER_STEP_INDEX[prevScreen];
  const nextStep = ORDER_STEP_INDEX[activeScreen];

  let mode: ScreenTransitionMode = 'none';
  let direction: SlideDirection = 'forward';

  if (prevStep !== undefined && nextStep !== undefined && prevStep !== nextStep) {
    mode = 'slide';
    direction = nextStep > prevStep ? 'forward' : 'backward';
  } else if (AUTH_ROOT_SCREENS.has(prevScreen) && AUTH_SUB_SCREENS.has(activeScreen)) {
    mode = 'slide';
    direction = 'forward';
  } else if (AUTH_SUB_SCREENS.has(prevScreen) && AUTH_ROOT_SCREENS.has(activeScreen)) {
    mode = 'slide';
    direction = 'backward';
  } else if (SHEET_SCREENS.has(activeScreen)) {
    mode = 'slideUp';
  }

  const isSheetActive = SHEET_SCREENS.has(activeScreen);
  const backdropScreen = isSheetActive
    ? lastTabScreenRef.current
    : mode === 'slide' && prevScreen !== activeScreen
      ? prevScreen
      : null;

  prevScreenRef.current = activeScreen;

  const renderScreenByName = (screen: string) => {
    switch (screen) {
      case 'register':
        return <RegisterScreen />;
      case 'home':
        return <HomeScreen />;
      case 'create_order':
        return <CreateOrderScreen />;
      case 'confirm_order':
        return <ConfirmOrderScreen />;
      case 'payment_verification':
        return <PaymentVerificationScreen />;
      case 'qr_screen':
        return <QrScreen />;
      case 'order_details':
        return <OrderDetailsScreen />;
      case 'transactions':
        return <TransactionsScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'login':
        return <LoginScreen />;
      case 'forgot_password':
        return <PasswordRecoveryScreen onSignIn={() => resetNavigationTo('login')} />;
      case 'mpin_login':
        return <MpinLoginScreen />;
      case 'mpin_recovery':
        return <MpinRecoveryScreen onExit={goBack} onDone={() => resetNavigationTo('home')} />;
      case 'mpin_create':
        return <MpinCreateScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'faq':
        return <FaqScreen />;
      default:
        return <RegisterScreen />;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      {backdropScreen && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {renderScreenByName(backdropScreen)}
        </View>
      )}
      <ScreenTransition
        transitionKey={activeScreen}
        mode={mode}
        direction={direction}
        exitSlideDown={isSheetActive}
      >
        {renderScreenByName(activeScreen)}
      </ScreenTransition>
    </View>
  );
}
