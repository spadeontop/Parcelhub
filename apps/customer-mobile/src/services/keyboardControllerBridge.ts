import React from 'react';
import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';

export interface NativeKeyboardControllerModule {
  KeyboardProvider: React.ComponentType<{
    children?: React.ReactNode;
    statusBarTranslucent?: boolean;
    navigationBarTranslucent?: boolean;
  }>;
  KeyboardAwareScrollView: React.ComponentType<any>;
  useReanimatedKeyboardAnimation: () => {
    height: { value: number };
    progress: { value: number };
  };
}

let cachedModule: NativeKeyboardControllerModule | null | undefined = undefined;

/**
 * Runtime feature detection matching EXPO_GO_AND_FCM_ARCHITECTURE.md.
 * Returns true only when react-native-keyboard-controller's native module
 * is compiled into the binary (standalone APK / EAS / dev build), and false in Expo Go / web.
 */
export function isKeyboardControllerNativeAvailable(): boolean {
  if (Platform.OS === 'web') return false;

  try {
    const hasTurbo = Boolean(
      TurboModuleRegistry.get?.('KeyboardController') ||
        TurboModuleRegistry.get?.('KeyboardControllerView'),
    );
    const hasLegacy = Boolean((NativeModules as Record<string, unknown>)?.KeyboardController);
    return hasTurbo || hasLegacy;
  } catch {
    return false;
  }
}

export function getNativeKeyboardController(): NativeKeyboardControllerModule | null {
  if (!isKeyboardControllerNativeAvailable()) return null;

  if (cachedModule !== undefined) {
    return cachedModule;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedModule = require('react-native-keyboard-controller') as NativeKeyboardControllerModule;
    return cachedModule;
  } catch {
    cachedModule = null;
    return null;
  }
}

/**
 * Root provider that activates native KeyboardProvider in standalone APK/dev builds
 * and acts as a zero-overhead passthrough in Expo Go / web.
 */
export const AppKeyboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const nativeMod = getNativeKeyboardController();
  if (!nativeMod?.KeyboardProvider) {
    return React.createElement(React.Fragment, null, children);
  }

  return React.createElement(
    nativeMod.KeyboardProvider,
    { statusBarTranslucent: true, navigationBarTranslucent: true },
    children,
  );
};
