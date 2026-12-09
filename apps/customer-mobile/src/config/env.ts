import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Intelligent API Base URL Detection:
 * - If EXPO_PUBLIC_API_URL is explicitly set, prefer it.
 * - If running on a physical device or Expo Go over LAN, extract the dev machine LAN IP from Constants.expoConfig.hostUri.
 * - If running on an Android Emulator, loopback to host machine via http://10.0.2.2:3000.
 * - If running on Web / iOS Simulator, loopback via http://localhost:3000.
 */
export function getDetectedApiUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.trim().replace(/\/+$/, '');
  }

  try {
    const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest?.debuggerHost;
    if (hostUri) {
      const ip = hostUri.split(':')[0];
      if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
        return `http://${ip}:3000`;
      }
    }
  } catch {}

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }

  return 'http://localhost:3000';
}

/**
 * Parses `EXPO_PUBLIC_AI_TRACKING_ID_MODE` case-insensitively and trimmed.
 */
export function isStrictTrackingIdMode(
  mode: string | undefined = process.env.EXPO_PUBLIC_AI_TRACKING_ID_MODE
): boolean {
  return mode?.trim().toLowerCase() === 'strict';
}

export const ENV = {
  HANDOFF_CUTOFF_TIME_MINS: 5,
  API_BASE_URL: getDetectedApiUrl(),
  DEFAULT_POLL_INTERVAL_SEC: 5,
  AI_TRACKING_ID_MODE: (process.env.EXPO_PUBLIC_AI_TRACKING_ID_MODE || '').trim().toLowerCase(),
  IS_STRICT_TRACKING_ID_MODE: isStrictTrackingIdMode(),
  SUPABASE_URL: (process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim(),
  SUPABASE_ANON_KEY: (
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim(),
};
