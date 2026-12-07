import { useSyncExternalStore } from 'react';

let isOpen = false;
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

function getSnapshot(): boolean {
  return isOpen;
}

export function openHelpSheet(): void {
  if (isOpen) return;
  isOpen = true;
  notify();
}

export function closeHelpSheet(): void {
  if (!isOpen) return;
  isOpen = false;
  notify();
}

export function useHelpSheetOpen(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
