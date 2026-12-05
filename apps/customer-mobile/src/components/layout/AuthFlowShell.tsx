import React, { useCallback, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  useWindowDimensions,
  View,
} from 'react-native';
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
  const { height } = useWindowDimensions();
  const isCompact = height < 700;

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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-[#2563eb]"
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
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
                <View
                  className="flex-1 bg-white px-4"
                  style={{
                    paddingTop: isCompact ? 24 : 32,
                    paddingBottom: isCompact ? 20 : 36,
                  }}
                >
                  {activeScreen === 'login' ? (
                    <LoginScreen embedded />
                  ) : (
                    <RegisterScreen
                      embedded
                      onHeaderChange={handleRegisterHeaderChange}
                    />
                  )}
                </View>
              </ScreenTransition>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </View>
  );
};
