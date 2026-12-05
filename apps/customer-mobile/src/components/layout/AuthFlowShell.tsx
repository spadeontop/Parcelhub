import React, { useCallback, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { AuthBrandHeader } from './AuthBrandHeader';
import { ScreenTransition, type ScreenTransitionMode } from '../common/ScreenTransition';
import type { SlideDirection } from '../common/motion';
import { HUB_INFO } from '../../constants/terminology';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { useNavigationUi } from '../../context/NavigationAndUiContext';

export interface AuthHeaderConfig {
  subtitle: string;
  onBack?: () => void;
}

interface AuthFlowShellProps {
  activeScreen: 'login' | 'register';
  mode: ScreenTransitionMode;
  direction: SlideDirection;
}

export const AuthFlowShell: React.FC<AuthFlowShellProps> = ({
  activeScreen,
  mode,
  direction,
}) => {
  const { resetNavigationTo } = useNavigationUi();

  const [registerHeader, setRegisterHeader] = useState<AuthHeaderConfig>({
    subtitle: 'Create your account',
    onBack: () => {
      Keyboard.dismiss();
      resetNavigationTo('login');
    },
  });

  const handleRegisterHeaderChange = useCallback((config: AuthHeaderConfig) => {
    setRegisterHeader(config);
  }, []);

  const headerSubtitle =
    activeScreen === 'register' ? registerHeader.subtitle : HUB_INFO.portalSubtitle;
  const headerOnBack =
    activeScreen === 'register' ? registerHeader.onBack : undefined;

  return (
    <View className="flex-1 bg-[#2563eb]">
      <AuthBrandHeader
        title={HUB_INFO.brandName}
        subtitle={headerSubtitle}
        onBack={headerOnBack}
      />

      <View className="flex-1 bg-white rounded-t-[28px] overflow-hidden">
        <ScreenTransition
          transitionKey={activeScreen}
          mode={mode}
          direction={direction}
        >
          {activeScreen === 'login' ? (
            <LoginScreen embedded />
          ) : (
            <RegisterScreen
              embedded
              onHeaderChange={handleRegisterHeaderChange}
            />
          )}
        </ScreenTransition>
      </View>
    </View>
  );
};
