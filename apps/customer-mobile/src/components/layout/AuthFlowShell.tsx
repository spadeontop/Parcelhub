import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { View } from 'react-native';
import { AuthBrandHeader } from './AuthBrandHeader';
import { AuthFlowHeaderContext, type AuthHeaderConfig } from './AuthSheetLayout';
import { ScreenTransition, type ScreenTransitionMode } from '../common/ScreenTransition';
import type { SlideDirection } from '../common/motion';
import { HUB_INFO } from '../../constants/terminology';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { MpinLoginScreen } from '../screens/MpinLoginScreen';
import { PasswordRecoveryScreen } from '../screens/PasswordRecoveryScreen';
import { MpinRecoveryScreen } from '../screens/MpinRecoveryScreen';
import { MpinCreateScreen } from '../screens/MpinCreateScreen';
import { useNavigationUi } from '../../context/NavigationAndUiContext';

export type AuthFlowScreen =
  | 'login'
  | 'register'
  | 'mpin_login'
  | 'forgot_password'
  | 'mpin_recovery'
  | 'mpin_create';

export const AUTH_FLOW_SCREENS = new Set<AuthFlowScreen>([
  'login',
  'register',
  'mpin_login',
  'forgot_password',
  'mpin_recovery',
  'mpin_create',
]);

interface AuthFlowShellProps {
  activeScreen: AuthFlowScreen;
  mode: ScreenTransitionMode;
  direction: SlideDirection;
}

export const AuthFlowShell: React.FC<AuthFlowShellProps> = ({
  activeScreen,
  mode,
  direction,
}) => {
  const { goBack, resetNavigationTo } = useNavigationUi();

  const onBackRef = useRef<(() => void) | undefined>(undefined);
  const [headerState, setHeaderState] = useState<{
    screen: AuthFlowScreen;
    subtitle: string;
    hasBack: boolean;
  }>({
    screen: activeScreen,
    subtitle: HUB_INFO.portalSubtitle,
    hasBack: false,
  });

  const syncHeader = useCallback(
    (config: AuthHeaderConfig) => {
      const nextSubtitle = config.subtitle ?? HUB_INFO.portalSubtitle;
      const nextHasBack = Boolean(config.onBack);
      onBackRef.current = config.onBack;
      setHeaderState((prev) =>
        prev.screen === activeScreen &&
        prev.subtitle === nextSubtitle &&
        prev.hasBack === nextHasBack
          ? prev
          : {
              screen: activeScreen,
              subtitle: nextSubtitle,
              hasBack: nextHasBack,
            }
      );
    },
    [activeScreen]
  );

  const handleHeaderBack = useCallback(() => {
    onBackRef.current?.();
  }, []);

  const headerContextValue = useMemo(
    () => ({ syncHeader }),
    [syncHeader]
  );

  const isSynced = headerState.screen === activeScreen;
  const headerSubtitle = isSynced ? headerState.subtitle : HUB_INFO.portalSubtitle;
  const headerOnBack =
    isSynced && headerState.hasBack ? handleHeaderBack : undefined;

  const renderAuthScreen = () => {
    switch (activeScreen) {
      case 'login':
        return <LoginScreen embedded />;
      case 'register':
        return <RegisterScreen embedded onHeaderChange={syncHeader} />;
      case 'mpin_login':
        return <MpinLoginScreen embedded />;
      case 'forgot_password':
        return <PasswordRecoveryScreen onSignIn={() => resetNavigationTo('login')} />;
      case 'mpin_recovery':
        return (
          <MpinRecoveryScreen
            onExit={goBack}
            onDone={() => resetNavigationTo('home')}
          />
        );
      case 'mpin_create':
        return <MpinCreateScreen />;
    }
  };

  return (
    <View className="flex-1 bg-[#2563eb]">
      <AuthBrandHeader
        title={HUB_INFO.brandName}
        subtitle={headerSubtitle}
        onBack={headerOnBack}
      />

      <View className="flex-1 bg-white rounded-t-[28px] overflow-hidden">
        <AuthFlowHeaderContext.Provider value={headerContextValue}>
          <ScreenTransition
            transitionKey={activeScreen}
            mode={mode}
            direction={direction}
          >
            {renderAuthScreen()}
          </ScreenTransition>
        </AuthFlowHeaderContext.Provider>
      </View>
    </View>
  );
};
