import React, {
  ComponentRef,
  createContext,
  ReactNode,
  RefObject,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { View } from 'react-native';
import { AnimatedSpotlightOverlay } from '../components/onboarding/AnimatedSpotlightOverlay';
import { measureTargetRef } from '../components/onboarding/measureTargetRef';
import {
  SpotlightStep,
  SpotlightTargetRect,
  SpotlightTourEntry,
  TutorialPartId,
} from '../components/onboarding/types';
import { v1Storage } from '../utils/storage';

export interface ActiveSpotlightPayload {
  targetRect: SpotlightTargetRect;
  step: SpotlightStep;
  stepIndex?: number;
  totalSteps?: number;
  /** When true (default), screens may swap in deterministic tutorial mock data. */
  useMockData?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onDismiss?: () => void;
}

export interface StartTourOptions {
  partId: TutorialPartId;
  entries: readonly SpotlightTourEntry[];
  /** When true (default), activates tutorial mock data before measuring step 1. */
  useMockData?: boolean;
  onComplete?: () => void;
}

export interface StartFirstTimeTourOptions extends StartTourOptions {
  /** Account ID used to persist per-part tutorial completion in storage. */
  customerId: string;
  /** Optional hook run right before launching the tour (only if not yet seen). */
  onBeforeStart?: () => void;
}

interface ActiveTourSession {
  id: number;
  partId: TutorialPartId;
  entries: readonly SpotlightTourEntry[];
  useMockData: boolean;
  onComplete?: () => void;
}

interface SpotlightContextValue {
  showSpotlight: (payload: ActiveSpotlightPayload) => void;
  startTour: (options: StartTourOptions) => void;
  /** Runs a tutorial tour only if this customer has never seen `partId`, then persists completion. */
  startFirstTimeTour: (options: StartFirstTimeTourOptions) => Promise<boolean>;
  hideSpotlight: () => void;
  /** Registers a shared layout target (e.g. BottomNav center + button) so any screen tour can measure it. */
  registerTarget: (
    id: string,
    ref: RefObject<ComponentRef<typeof View> | null>
  ) => () => void;
  measureRegisteredTarget: (id: string) => Promise<SpotlightTargetRect | null>;
  isSpotlightActive: boolean;
  /** True while a spotlight tour is active and requests deterministic tutorial mock data. */
  isTutorialMode: boolean;
  /** Currently active tutorial part ID, if any. */
  activePartId: TutorialPartId | null;
  /** Currently displayed spotlight step ID, if any. */
  activeStepId: string | null;
  /** Queued tutorial part requested for manual replay (including across screens). */
  pendingReplayPartId: TutorialPartId | null;
  /** Requests a manual replay of a screen tutorial once that screen is visible. */
  requestTourReplay: (
    partId: TutorialPartId,
    options?: { onComplete?: () => void }
  ) => void;
  /** Clears a queued replay request for the matching partId and returns its completion callback, if any. */
  clearPendingReplay: (partId: TutorialPartId) => (() => void) | undefined;
}

const SpotlightContext = createContext<SpotlightContextValue | null>(null);

const waitTwoFrames = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });

export const SpotlightProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [active, setActive] = useState<ActiveSpotlightPayload | null>(null);
  const [tourSession, setTourSession] = useState<ActiveTourSession | null>(null);
  const [pendingReplayPartId, setPendingReplayPartId] =
    useState<TutorialPartId | null>(null);
  const replayExpiryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingReplayRef = useRef<{
    partId: TutorialPartId;
    onComplete?: () => void;
  } | null>(null);

  const clearPendingReplay = useCallback((partId: TutorialPartId) => {
    let consumedOnComplete: (() => void) | undefined;
    if (pendingReplayRef.current?.partId === partId) {
      consumedOnComplete = pendingReplayRef.current.onComplete;
      pendingReplayRef.current = null;
    }
    setPendingReplayPartId((current) => {
      if (current !== partId) return current;
      if (replayExpiryTimerRef.current) {
        clearTimeout(replayExpiryTimerRef.current);
        replayExpiryTimerRef.current = null;
      }
      return null;
    });
    return consumedOnComplete;
  }, []);

  const requestTourReplay = useCallback(
    (partId: TutorialPartId, options?: { onComplete?: () => void }) => {
      if (replayExpiryTimerRef.current) {
        clearTimeout(replayExpiryTimerRef.current);
      }
      pendingReplayRef.current = {
        partId,
        onComplete: options?.onComplete,
      };
      setPendingReplayPartId(partId);
      // Auto-expire unconsumed requests so navigating away never triggers a stale tour later
      replayExpiryTimerRef.current = setTimeout(() => {
        replayExpiryTimerRef.current = null;
        if (pendingReplayRef.current?.partId === partId) {
          pendingReplayRef.current = null;
        }
        setPendingReplayPartId((current) => (current === partId ? null : current));
      }, 2500);
    },
    []
  );

  const sessionIdRef = useRef(0);
  const tourSessionRef = useRef<ActiveTourSession | null>(null);
  tourSessionRef.current = tourSession;
  const checkedFirstTimePartsRef = useRef<Set<string>>(new Set());
  const registeredTargetsRef = useRef<
    Map<string, RefObject<ComponentRef<typeof View> | null>>
  >(new Map());

  const registerTarget = useCallback(
    (id: string, ref: RefObject<ComponentRef<typeof View> | null>) => {
      registeredTargetsRef.current.set(id, ref);
      return () => {
        if (registeredTargetsRef.current.get(id) === ref) {
          registeredTargetsRef.current.delete(id);
        }
      };
    },
    []
  );

  const measureRegisteredTarget = useCallback(
    (id: string): Promise<SpotlightTargetRect | null> => {
      const ref = registeredTargetsRef.current.get(id);
      if (!ref) return Promise.resolve(null);
      return measureTargetRef(ref);
    },
    []
  );

  const endTour = useCallback(() => {
    sessionIdRef.current += 1;
    const finishedSession = tourSessionRef.current;
    tourSessionRef.current = null;
    setTourSession(null);
    setActive(null);
    finishedSession?.onComplete?.();
  }, []);

  const showTourStepAt = useCallback(
    async (
      session: ActiveTourSession,
      startIndex: number,
      direction: 1 | -1 = 1
    ) => {
      for (
        let idx = startIndex;
        idx >= 0 && idx < session.entries.length;
        idx += direction
      ) {
        if (sessionIdRef.current !== session.id) return;
        const entry = session.entries[idx];
        const rect = await entry.measure();
        if (sessionIdRef.current !== session.id) return;

        if (rect && rect.width > 0 && rect.height > 0) {
          setActive({
            targetRect: rect,
            step: entry.step,
            stepIndex: idx,
            totalSteps: session.entries.length,
            useMockData: session.useMockData,
            onPrev:
              idx > 0
                ? () => {
                    void showTourStepAt(session, idx - 1, -1);
                  }
                : undefined,
            onNext:
              idx < session.entries.length - 1
                ? () => {
                    void showTourStepAt(session, idx + 1, 1);
                  }
                : undefined,
          });
          return;
        }
      }

      // No measurable steps left when moving forward — exit cleanly
      if (direction === 1 && sessionIdRef.current === session.id) {
        endTour();
      }
    },
    [endTour]
  );

  const showSpotlight = useCallback((payload: ActiveSpotlightPayload) => {
    sessionIdRef.current += 1;
    tourSessionRef.current = null;
    setTourSession(null);
    setActive(payload);
  }, []);

  const startTour = useCallback(
    (options: StartTourOptions) => {
      if (options.entries.length === 0) return;

      const nextId = sessionIdRef.current + 1;
      sessionIdRef.current = nextId;

      const session: ActiveTourSession = {
        id: nextId,
        partId: options.partId,
        entries: options.entries,
        useMockData: options.useMockData !== false,
        onComplete: options.onComplete,
      };

      tourSessionRef.current = session;
      setTourSession(session);

      // Wait two frames so screens swap in mock data & finish layout before measuring Step 1
      void waitTwoFrames().then(() => {
        if (sessionIdRef.current !== nextId) return;
        void showTourStepAt(session, 0);
      });
    },
    [showTourStepAt]
  );

  const startFirstTimeTour = useCallback(
    async (options: StartFirstTimeTourOptions): Promise<boolean> => {
      const { customerId, partId, onBeforeStart, ...tourOptions } = options;
      const cacheKey = `${customerId}:${partId}`;
      if (checkedFirstTimePartsRef.current.has(cacheKey)) {
        return false;
      }
      checkedFirstTimePartsRef.current.add(cacheKey);

      const seenParts = await v1Storage.getSeenTutorials(customerId);
      if (seenParts.includes(partId)) {
        return false;
      }

      // Persist immediately so a force-quit or skip never loops the tutorial on next visit
      await v1Storage.markTutorialSeen(customerId, partId);
      onBeforeStart?.();
      startTour({ ...tourOptions, partId });
      return true;
    },
    [startTour]
  );

  const hideSpotlight = useCallback(() => {
    endTour();
  }, [endTour]);

  const handleDismiss = useCallback(() => {
    setActive((current) => {
      current?.onDismiss?.();
      return null;
    });
    if (tourSessionRef.current) {
      const finished = tourSessionRef.current;
      sessionIdRef.current += 1;
      tourSessionRef.current = null;
      setTourSession(null);
      finished.onComplete?.();
    }
  }, []);

  const isTutorialMode =
    (tourSession !== null && tourSession.useMockData) ||
    (active !== null && active.useMockData !== false);

  const value = useMemo<SpotlightContextValue>(
    () => ({
      showSpotlight,
      startTour,
      startFirstTimeTour,
      hideSpotlight,
      registerTarget,
      measureRegisteredTarget,
      isSpotlightActive: active !== null || tourSession !== null,
      isTutorialMode,
      activePartId: tourSession?.partId ?? null,
      activeStepId: active?.step.id ?? null,
      pendingReplayPartId,
      requestTourReplay,
      clearPendingReplay,
    }),
    [
      active,
      clearPendingReplay,
      hideSpotlight,
      isTutorialMode,
      measureRegisteredTarget,
      pendingReplayPartId,
      registerTarget,
      requestTourReplay,
      showSpotlight,
      startFirstTimeTour,
      startTour,
      tourSession,
    ]
  );

  return (
    <SpotlightContext.Provider value={value}>
      {children}
      <AnimatedSpotlightOverlay
        visible={active !== null}
        targetRect={active?.targetRect ?? null}
        step={active?.step ?? null}
        stepIndex={active?.stepIndex}
        totalSteps={active?.totalSteps}
        onPrev={active?.onPrev}
        onNext={active?.onNext}
        onDismiss={handleDismiss}
      />
    </SpotlightContext.Provider>
  );
};

export const useSpotlight = (): SpotlightContextValue => {
  const ctx = useContext(SpotlightContext);
  if (!ctx) {
    throw new Error('useSpotlight must be used within a SpotlightProvider');
  }
  return ctx;
};
