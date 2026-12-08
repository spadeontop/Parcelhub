import * as SecureStore from 'expo-secure-store';
import { JWTToken, CustomerProfile } from '../types/api';

const V1_PRE_AUTH_TOKEN_KEY = 'parcelhub_v1_pre_auth_token';
const V1_AUTH_TOKEN_KEY = 'parcelhub_v1_auth_token';
const V1_REFRESH_TOKEN_KEY = 'parcelhub_v1_refresh_token';
const V1_PROFILE_KEY = 'parcelhub_v1_customer_profile';
const V1_PUSH_ENABLED_KEY = 'parcelhub_v1_push_notifications_enabled';
const V1_REGISTRATION_DRAFT_KEY = 'parcelhub_v1_registration_draft';
const V1_LAST_RECIPIENT_NAME_KEY = 'parcelhub_v1_last_recipient_name';
const V1_READ_NOTIFICATIONS_PREFIX = 'parcelhub_v1_read_notifications.';
const V1_SEEN_TUTORIALS_PREFIX = 'parcelhub_v1_seen_tutorials.';
const V1_WELCOME_INTRO_SEEN_KEY = 'parcelhub_v1_welcome_intro_seen';
const V1_PREFERRED_SHOP_APPS_KEY = 'parcelhub_v1_preferred_shop_apps';

export type StoredShopAppId = 'shopee' | 'lazada' | 'tiktok' | 'other';
const VALID_SHOP_APP_IDS = new Set<string>(['shopee', 'lazada', 'tiktok', 'other']);

export type RegistrationDraft = {
  currentStep: 1 | 2 | 3;
  firstName: string;
  lastName: string;
  middleInitial: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  resendDeadline: number;
};

const isWeb = typeof window !== 'undefined' && Boolean(window.localStorage);

const storageAdapter = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (isWeb) {
        return window.localStorage.getItem(key);
      }
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (isWeb) {
        window.localStorage.setItem(key, value);
        return;
      }
      await SecureStore.setItemAsync(key, value);
    } catch {}
  },

  async deleteItem(key: string): Promise<void> {
    try {
      if (isWeb) {
        window.localStorage.removeItem(key);
        return;
      }
      await SecureStore.deleteItemAsync(key);
    } catch {}
  },
};

let readNotificationWriteQueue = Promise.resolve();
let seenTutorialWriteQueue = Promise.resolve();

async function loadSeenTutorialParts(customerId: string): Promise<string[]> {
  const raw = await storageAdapter.getItem(V1_SEEN_TUTORIALS_PREFIX + customerId);
  if (!raw) return [];
  try {
    const parts: unknown = JSON.parse(raw);
    return Array.isArray(parts)
      ? parts.filter((part): part is string => typeof part === 'string')
      : [];
  } catch {
    return [];
  }
}

async function loadReadNotificationIds(customerId: string): Promise<string[]> {
  const raw = await storageAdapter.getItem(V1_READ_NOTIFICATIONS_PREFIX + customerId);
  if (!raw) return [];
  try {
    const ids: unknown = JSON.parse(raw);
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export const v1Storage = {
  async getReadNotificationIds(customerId: string): Promise<string[]> {
    await readNotificationWriteQueue;
    return loadReadNotificationIds(customerId);
  },

  addReadNotificationIds(customerId: string, ids: readonly string[]): Promise<void> {
    readNotificationWriteQueue = readNotificationWriteQueue.then(async () => {
      const stored = new Set(await loadReadNotificationIds(customerId));
      const previousSize = stored.size;
      ids.forEach((id) => stored.add(id));
      if (stored.size > previousSize) {
        await storageAdapter.setItem(
          V1_READ_NOTIFICATIONS_PREFIX + customerId,
          JSON.stringify([...stored])
        );
      }
    });
    return readNotificationWriteQueue;
  },

  async getSeenTutorials(customerId: string): Promise<string[]> {
    await seenTutorialWriteQueue;
    return loadSeenTutorialParts(customerId);
  },

  markTutorialSeen(customerId: string, partId: string): Promise<void> {
    seenTutorialWriteQueue = seenTutorialWriteQueue.then(async () => {
      const stored = new Set(await loadSeenTutorialParts(customerId));
      if (!stored.has(partId)) {
        stored.add(partId);
        await storageAdapter.setItem(
          V1_SEEN_TUTORIALS_PREFIX + customerId,
          JSON.stringify([...stored])
        );
      }
    });
    return seenTutorialWriteQueue;
  },

  clearSeenTutorials(customerId: string): Promise<void> {
    seenTutorialWriteQueue = seenTutorialWriteQueue.then(async () => {
      await storageAdapter.deleteItem(V1_SEEN_TUTORIALS_PREFIX + customerId);
    });
    return seenTutorialWriteQueue;
  },

  async getPreAuthToken(): Promise<JWTToken | null> {
    return (await storageAdapter.getItem(V1_PRE_AUTH_TOKEN_KEY)) as JWTToken | null;
  },

  async setPreAuthToken(token: JWTToken): Promise<void> {
    await storageAdapter.setItem(V1_PRE_AUTH_TOKEN_KEY, token);
  },

  async clearPreAuthToken(): Promise<void> {
    await storageAdapter.deleteItem(V1_PRE_AUTH_TOKEN_KEY);
  },

  async getAuthToken(): Promise<JWTToken | null> {
    return (await storageAdapter.getItem(V1_AUTH_TOKEN_KEY)) as JWTToken | null;
  },

  async setAuthToken(token: JWTToken): Promise<void> {
    await storageAdapter.setItem(V1_AUTH_TOKEN_KEY, token);
  },

  async clearAuthToken(): Promise<void> {
    await storageAdapter.deleteItem(V1_AUTH_TOKEN_KEY);
  },

  async getRefreshToken(): Promise<JWTToken | null> {
    return (await storageAdapter.getItem(V1_REFRESH_TOKEN_KEY)) as JWTToken | null;
  },

  async setRefreshToken(token: JWTToken): Promise<void> {
    await storageAdapter.setItem(V1_REFRESH_TOKEN_KEY, token);
  },

  async clearRefreshToken(): Promise<void> {
    await storageAdapter.deleteItem(V1_REFRESH_TOKEN_KEY);
  },

  async getCustomerProfile(): Promise<CustomerProfile | null> {
    try {
      const raw = await storageAdapter.getItem(V1_PROFILE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  async setCustomerProfile(profile: CustomerProfile): Promise<void> {
    await storageAdapter.setItem(V1_PROFILE_KEY, JSON.stringify(profile));
  },

  async clearCustomerProfile(): Promise<void> {
    await storageAdapter.deleteItem(V1_PROFILE_KEY);
  },

  async getPushNotificationsEnabled(): Promise<boolean> {
    const val = await storageAdapter.getItem(V1_PUSH_ENABLED_KEY);
    return val === null ? true : val === 'true';
  },

  async setPushNotificationsEnabled(enabled: boolean): Promise<void> {
    await storageAdapter.setItem(V1_PUSH_ENABLED_KEY, enabled ? 'true' : 'false');
  },

  async getRegistrationDraft(): Promise<RegistrationDraft | null> {
    try {
      const raw = await storageAdapter.getItem(V1_REGISTRATION_DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      const step = parsed.currentStep === 2 || parsed.currentStep === 3 ? parsed.currentStep : 1;
      return {
        currentStep: step,
        firstName: typeof parsed.firstName === 'string' ? parsed.firstName : '',
        lastName: typeof parsed.lastName === 'string' ? parsed.lastName : '',
        middleInitial: typeof parsed.middleInitial === 'string' ? parsed.middleInitial : '',
        email: typeof parsed.email === 'string' ? parsed.email : '',
        phone: typeof parsed.phone === 'string' ? parsed.phone : '',
        password: typeof parsed.password === 'string' ? parsed.password : '',
        confirmPassword: typeof parsed.confirmPassword === 'string' ? parsed.confirmPassword : '',
        resendDeadline: typeof parsed.resendDeadline === 'number' ? parsed.resendDeadline : 0,
      };
    } catch {
      return null;
    }
  },

  async setRegistrationDraft(draft: RegistrationDraft): Promise<void> {
    await storageAdapter.setItem(V1_REGISTRATION_DRAFT_KEY, JSON.stringify(draft));
  },

  async clearRegistrationDraft(): Promise<void> {
    await storageAdapter.deleteItem(V1_REGISTRATION_DRAFT_KEY);
  },

  async getLastRecipientName(): Promise<string | null> {
    const val = await storageAdapter.getItem(V1_LAST_RECIPIENT_NAME_KEY);
    const trimmed = val?.trim();
    return trimmed ? trimmed : null;
  },

  async setLastRecipientName(name: string): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) return;
    await storageAdapter.setItem(V1_LAST_RECIPIENT_NAME_KEY, trimmed);
  },

  async clearLastRecipientName(): Promise<void> {
    await storageAdapter.deleteItem(V1_LAST_RECIPIENT_NAME_KEY);
  },

  async getWelcomeIntroSeen(): Promise<boolean> {
    const val = await storageAdapter.getItem(V1_WELCOME_INTRO_SEEN_KEY);
    return val === 'true';
  },

  async setWelcomeIntroSeen(seen: boolean): Promise<void> {
    await storageAdapter.setItem(V1_WELCOME_INTRO_SEEN_KEY, seen ? 'true' : 'false');
  },

  async getPreferredShopApps(): Promise<StoredShopAppId[]> {
    const raw = await storageAdapter.getItem(V1_PREFERRED_SHOP_APPS_KEY);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter(
            (item): item is StoredShopAppId =>
              typeof item === 'string' && VALID_SHOP_APP_IDS.has(item)
          )
        : [];
    } catch {
      return [];
    }
  },

  async setPreferredShopApps(apps: readonly StoredShopAppId[]): Promise<void> {
    const sanitized = apps.filter((item) => VALID_SHOP_APP_IDS.has(item));
    await storageAdapter.setItem(V1_PREFERRED_SHOP_APPS_KEY, JSON.stringify(sanitized));
  },

  async clearAllTokens(): Promise<void> {
    await Promise.all([
      storageAdapter.deleteItem(V1_PRE_AUTH_TOKEN_KEY),
      storageAdapter.deleteItem(V1_AUTH_TOKEN_KEY),
      storageAdapter.deleteItem(V1_REFRESH_TOKEN_KEY),
      storageAdapter.deleteItem(V1_PROFILE_KEY),
      storageAdapter.deleteItem(V1_REGISTRATION_DRAFT_KEY),
      storageAdapter.deleteItem(V1_LAST_RECIPIENT_NAME_KEY),
    ]);
  },
};
