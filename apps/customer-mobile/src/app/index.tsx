import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useNavigationUi } from '../context/NavigationAndUiContext';
import {
  SetupCarousel,
  WelcomeOnboardingFlow,
  type SetupCarouselHandle,
  type ShopAppId,
  type WelcomeOnboardingFlowHandle,
  type WelcomeOnboardingResult,
} from '../components/onboarding/welcome';
import {
  closeWelcomeModal,
  openWelcomeOnboarding,
  useWelcomeModalState,
} from '../components/modals/welcomeModalStore';
import { v1Storage } from '../utils/storage';
import { ScreenTransition, type ScreenTransitionMode } from '../components/common/ScreenTransition';
import type { SlideDirection } from '../components/common/motion';
import { HomeScreen } from '../components/screens/HomeScreen';
import { BottomNav } from '../components/layout/BottomNav';
import { CreateOrderScreen } from '../components/screens/CreateOrderScreen';
import { PaymentVerificationScreen } from '../components/screens/PaymentVerificationScreen';
import { QrScreen } from '../components/screens/QrScreen';
import { OrderDetailsScreen } from '../components/screens/OrderDetailsScreen';
import { TransactionsScreen } from '../components/screens/TransactionsScreen';
import { NotificationsScreen } from '../components/screens/NotificationsScreen';
import {
  AUTH_FLOW_SCREENS,
  AuthFlowShell,
  type AuthFlowScreen,
} from '../components/layout/AuthFlowShell';
import { ProfileScreen } from '../components/screens/ProfileScreen';
import { FaqScreen } from '../components/screens/FaqScreen';

const ORDER_STEP_INDEX: Partial<Record<string, number>> = {
  create_order: 0,
  payment_verification: 1,
};

const TAB_SCREENS = new Set(['home', 'transactions', 'notifications', 'profile']);
const AUTH_ROOT_SCREENS = new Set(['login', 'mpin_login']);
const AUTH_SUB_SCREENS = new Set(['register', 'forgot_password', 'mpin_recovery', 'mpin_create']);
const SHEET_DEPTH: Partial<Record<string, number>> = {
  create_order: 1,
  payment_verification: 1,
  order_details: 1,
  faq: 2,
  qr_screen: 2,
};

export default function IndexPage() {
  const { activeScreen } = useNavigationUi();
  const welcomeModalState = useWelcomeModalState();
  const [savedShopApps, setSavedShopApps] = useState<ShopAppId[]>([]);
  const welcomeFlowRef = useRef<WelcomeOnboardingFlowHandle>(null);
  const setupCarouselRef = useRef<SetupCarouselHandle>(null);
  const prevScreenRef = useRef<string>(activeScreen);
  const lastTabScreenRef = useRef<string>('home');
  const lastDepth1ScreenRef = useRef<string | null>(null);
  const mountedTabsRef = useRef<Set<string>>(new Set(['home']));

  useEffect(() => {
    if (activeScreen !== 'home') return;
    let active = true;
    Promise.all([
      v1Storage.getWelcomeIntroSeen(),
      v1Storage.getPreferredShopApps(),
    ]).then(([seen, apps]) => {
      if (!active) return;
      setSavedShopApps(apps);
      if (!seen) {
        openWelcomeOnboarding(false);
      }
    });
    return () => {
      active = false;
    };
  }, [activeScreen]);

  const handleWelcomeComplete = useCallback((result: WelcomeOnboardingResult) => {
    closeWelcomeModal();
    setSavedShopApps(result.preferredShopApps);
    void v1Storage.setPreferredShopApps(result.preferredShopApps);
    void v1Storage.setWelcomeIntroSeen(true);
  }, []);

  const handleWelcomeSkip = useCallback(() => {
    closeWelcomeModal();
    void v1Storage.setWelcomeIntroSeen(true);
  }, []);

  const handleWelcomeBackRequest = useCallback(() => {
    if (welcomeModalState?.mode === 'app_guide') {
      if (setupCarouselRef.current) {
        setupCarouselRef.current.handleBack();
        return;
      }
      closeWelcomeModal();
      return;
    }
    if (welcomeFlowRef.current) {
      welcomeFlowRef.current.handleBack();
      return;
    }
    handleWelcomeSkip();
  }, [handleWelcomeSkip, welcomeModalState]);

  const welcomeModal = (
    <Modal
      visible={welcomeModalState !== null}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={handleWelcomeBackRequest}
    >
      {welcomeModalState?.mode === 'app_guide' ? (
        <SetupCarousel
          ref={setupCarouselRef}
          guidedApps={[welcomeModalState.app]}
          onBack={closeWelcomeModal}
          onDone={closeWelcomeModal}
        />
      ) : welcomeModalState?.mode === 'welcome' ? (
        <WelcomeOnboardingFlow
          ref={welcomeFlowRef}
          initialShopApps={savedShopApps}
          onComplete={handleWelcomeComplete}
          onSkip={handleWelcomeSkip}
        />
      ) : null}
    </Modal>
  );

  const prevScreen = prevScreenRef.current;
  const prevDepth = SHEET_DEPTH[prevScreen] ?? 0;
  const nextDepth = SHEET_DEPTH[activeScreen] ?? 0;

  if (TAB_SCREENS.has(activeScreen)) {
    lastTabScreenRef.current = activeScreen;
    lastDepth1ScreenRef.current = null;
    mountedTabsRef.current.add(activeScreen);
  } else if (nextDepth === 1) {
    lastDepth1ScreenRef.current = activeScreen;
  }

  const prevStep = ORDER_STEP_INDEX[prevScreen];
  const nextStep = ORDER_STEP_INDEX[activeScreen];

  let mode: ScreenTransitionMode = 'none';
  let direction: SlideDirection = 'forward';

  if (prevStep !== undefined && nextStep !== undefined && prevStep !== nextStep) {
    mode = 'slide';
    direction = nextStep > prevStep ? 'forward' : 'backward';
  } else if (prevScreen === 'register' && activeScreen === 'mpin_create') {
    mode = 'slide';
    direction = 'forward';
  } else if (AUTH_ROOT_SCREENS.has(prevScreen) && AUTH_SUB_SCREENS.has(activeScreen)) {
    mode = 'slide';
    direction = 'forward';
  } else if (AUTH_SUB_SCREENS.has(prevScreen) && AUTH_ROOT_SCREENS.has(activeScreen)) {
    mode = 'slide';
    direction = 'backward';
  } else if (nextDepth > prevDepth) {
    mode = 'slideUp';
  } else if (nextDepth < prevDepth) {
    // Closing a higher sheet reveals the lower screen still underneath
    mode = 'none';
  } else if (nextDepth > 0 && prevScreen !== activeScreen) {
    mode = 'slideUp';
  }

  const isSheetActive = nextDepth > 0;
  const backdropScreen =
    nextDepth === 2 && lastDepth1ScreenRef.current
      ? lastDepth1ScreenRef.current
      : isSheetActive
        ? lastTabScreenRef.current
        : null;
  const sheetZIndex = nextDepth === 2 ? 20 : nextDepth === 1 ? 10 : 1;

  prevScreenRef.current = activeScreen;

  const renderScreenByName = (screen: string) => {
    switch (screen) {
      case 'home':
        return <HomeScreen />;
      case 'create_order':
        return <CreateOrderScreen />;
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
      case 'profile':
        return <ProfileScreen />;
      case 'faq':
        return <FaqScreen />;
      default:
        return <HomeScreen />;
    }
  };

  const isTabScreen = TAB_SCREENS.has(activeScreen);
  const isTabOrSheet = isTabScreen || isSheetActive;
  const activeTab = (
    isTabScreen ? activeScreen : lastTabScreenRef.current
  ) as 'home' | 'transactions' | 'notifications' | 'profile';

  const isAuthFlowScreen = AUTH_FLOW_SCREENS.has(activeScreen as AuthFlowScreen);
  const isInternalAuthSlide =
    isAuthFlowScreen && AUTH_FLOW_SCREENS.has(prevScreen as AuthFlowScreen);
  const outerTransitionKey = isAuthFlowScreen ? 'auth_flow' : activeScreen;
  const outerMode: ScreenTransitionMode = isInternalAuthSlide ? 'none' : mode;

  if (isTabOrSheet) {
    return (
      <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
        <View style={[StyleSheet.absoluteFill, { zIndex: 1, elevation: 0 }]}>
          {Array.from(mountedTabsRef.current).map((tab) => {
            const isActiveTab = isTabScreen && activeScreen === tab;
            const isBackdropTab = isSheetActive && lastTabScreenRef.current === tab;
            const isVisible = isActiveTab || isBackdropTab;

            return (
              <View
                key={tab}
                pointerEvents={isActiveTab ? 'auto' : 'none'}
                style={[
                  StyleSheet.absoluteFill,
                  isVisible ? { zIndex: 1 } : { display: 'none', zIndex: 0 },
                ]}
              >
                {renderScreenByName(tab)}
              </View>
            );
          })}
          {isTabScreen && <BottomNav activeTab={activeTab} />}
        </View>

        {isSheetActive && (
          <View
            style={[StyleSheet.absoluteFill, { zIndex: sheetZIndex, elevation: sheetZIndex }]}
            pointerEvents="box-none"
          >
            {nextDepth === 2 && lastDepth1ScreenRef.current && (
              <View style={StyleSheet.absoluteFill} pointerEvents="none">
                {renderScreenByName(lastDepth1ScreenRef.current)}
              </View>
            )}
            <ScreenTransition
              transitionKey={outerTransitionKey}
              mode={outerMode}
              direction={direction}
              exitSlideDown={isSheetActive}
              zIndex={sheetZIndex}
            >
              {renderScreenByName(activeScreen)}
            </ScreenTransition>
          </View>
        )}
        {welcomeModal}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      {backdropScreen && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {renderScreenByName(backdropScreen)}
        </View>
      )}
      <ScreenTransition
        transitionKey={outerTransitionKey}
        mode={outerMode}
        direction={direction}
        exitSlideDown={isSheetActive}
        zIndex={sheetZIndex}
      >
        {isAuthFlowScreen ? (
          <AuthFlowShell
            activeScreen={activeScreen as AuthFlowScreen}
            mode={isInternalAuthSlide ? mode : 'none'}
            direction={direction}
          />
        ) : (
          renderScreenByName(activeScreen)
        )}
      </ScreenTransition>
      {welcomeModal}
    </View>
  );
}
