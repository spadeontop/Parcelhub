import { useSyncExternalStore } from 'react';
import type { GuidedShopAppId } from '../onboarding/welcome/AppSetupParts';

export type WelcomeModalState =
  | null
  | { readonly mode: 'welcome'; readonly manual: boolean }
  | { readonly mode: 'app_guide'; readonly app: GuidedShopAppId };

let currentState: WelcomeModalState = null;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): WelcomeModalState {
  return currentState;
}

export function openWelcomeOnboarding(manual = true): void {
  currentState = { mode: 'welcome', manual };
  notify();
}

export function openAppSetupGuide(app: GuidedShopAppId): void {
  currentState = { mode: 'app_guide', app };
  notify();
}

export function closeWelcomeModal(): void {
  if (currentState === null) return;
  currentState = null;
  notify();
}

export function useWelcomeModalState(): WelcomeModalState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
