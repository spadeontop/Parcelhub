import { useEffect, useRef, type RefObject } from 'react';
import { useSpotlight } from '../../context/SpotlightContext';
import type { SpotlightTourEntry, TutorialPartId } from './types';

export interface UseSpotlightReplayOptions {
  partId: TutorialPartId;
  isActiveScreen: boolean;
  isReady?: boolean;
  entriesRef: RefObject<readonly SpotlightTourEntry[]>;
  useMockData?: boolean;
  delayMs?: number;
  onBeforeStart?: () => void;
}

/**
 * Consumes a queued manual replay request for `partId` once its screen is active and ready.
 * Automatically clears stale replay requests if the user leaves the screen before the tour starts.
 */
export function useSpotlightReplay({
  partId,
  isActiveScreen,
  isReady = true,
  entriesRef,
  useMockData = true,
  delayMs = 240,
  onBeforeStart,
}: UseSpotlightReplayOptions): void {
  const { startTour, pendingReplayPartId, clearPendingReplay } = useSpotlight();
  const onBeforeStartRef = useRef(onBeforeStart);
  onBeforeStartRef.current = onBeforeStart;

  const wasActiveRef = useRef(isActiveScreen);

  useEffect(() => {
    const wasActive = wasActiveRef.current;
    wasActiveRef.current = isActiveScreen;
    if (wasActive && !isActiveScreen && pendingReplayPartId === partId) {
      clearPendingReplay(partId);
    }
  }, [clearPendingReplay, isActiveScreen, partId, pendingReplayPartId]);

  useEffect(() => {
    if (!isActiveScreen || !isReady || pendingReplayPartId !== partId) {
      return;
    }

    const timer = setTimeout(() => {
      const onComplete = clearPendingReplay(partId);
      onBeforeStartRef.current?.();
      startTour({
        partId,
        entries: entriesRef.current,
        useMockData,
        onComplete,
      });
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [
    clearPendingReplay,
    delayMs,
    entriesRef,
    isActiveScreen,
    isReady,
    partId,
    pendingReplayPartId,
    startTour,
    useMockData,
  ]);
}
