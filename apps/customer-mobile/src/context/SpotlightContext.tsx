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
  hideSpotlight: () => void;
  /** Registers a shared layout target (e.g. BottomNav center + button) so any screen tour can measure it. */
  registerTarget: (
    id: string,
    ref: RefObject<ComponentRef<typeof View> | null>
  ) => () => void;
  measureRegisteredTarget: (id: string) => Promise<SpotlightTargetRect | null>;
  /** Temporary test trigger: incremented when Home tab is tapped twice in succession. */
  homeTriggerCount: number;
  triggerHomeSpotlight: () => void;
  isSpotlightActive: boolean;
  /** True while a spotlight tour is active and requests deterministic tutorial mock data. */
  isTutorialMode: boolean;
  /** Currently active tutorial part ID, if any. */
  activePartId: TutorialPartId | null;
  /** Currently displayed spotlight step ID, if any. */
  activeStepId: string | null;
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
  const [homeTriggerCount, setHomeTriggerCount] = useState(0);

  const sessionIdRef = useRef(0);
  const tourSessionRef = useRef<ActiveTourSession | null>(null);
  tourSessionRef.current = tourSession;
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

  const hideSpotlight = useCallback(() => {
    endTour();
  }, [endTour]);

  const triggerHomeSpotlight = useCallback(() => {
    setHomeTriggerCount((c) => c + 1);
  }, []);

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
      hideSpotlight,
      registerTarget,
      measureRegisteredTarget,
      homeTriggerCount,
      triggerHomeSpotlight,
      isSpotlightActive: active !== null || tourSession !== null,
      isTutorialMode,
      activePartId: tourSession?.partId ?? null,
      activeStepId: active?.step.id ?? null,
    }),
    [
      active,
      hideSpotlight,
      homeTriggerCount,
      isTutorialMode,
      measureRegisteredTarget,
      registerTarget,
      showSpotlight,
      startTour,
      tourSession,
      triggerHomeSpotlight,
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
