import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { AnimatedSpotlightOverlay } from '../components/onboarding/AnimatedSpotlightOverlay';
import {
  SpotlightStep,
  SpotlightTargetRect,
} from '../components/onboarding/types';

export interface ActiveSpotlightPayload {
  targetRect: SpotlightTargetRect;
  step: SpotlightStep;
  stepIndex?: number;
  totalSteps?: number;
  onNext?: () => void;
  onDismiss?: () => void;
}

interface SpotlightContextValue {
  showSpotlight: (payload: ActiveSpotlightPayload) => void;
  hideSpotlight: () => void;
  /** Temporary test trigger: incremented when Home tab is tapped twice in succession. */
  homeTriggerCount: number;
  triggerHomeSpotlight: () => void;
  isSpotlightActive: boolean;
}

const SpotlightContext = createContext<SpotlightContextValue | null>(null);

export const SpotlightProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [active, setActive] = useState<ActiveSpotlightPayload | null>(null);
  const [homeTriggerCount, setHomeTriggerCount] = useState(0);

  const showSpotlight = useCallback((payload: ActiveSpotlightPayload) => {
    setActive(payload);
  }, []);

  const hideSpotlight = useCallback(() => {
    setActive(null);
  }, []);

  const triggerHomeSpotlight = useCallback(() => {
    setHomeTriggerCount((c) => c + 1);
  }, []);

  const handleDismiss = useCallback(() => {
    setActive((current) => {
      current?.onDismiss?.();
      return null;
    });
  }, []);

  const value = useMemo<SpotlightContextValue>(
    () => ({
      showSpotlight,
      hideSpotlight,
      homeTriggerCount,
      triggerHomeSpotlight,
      isSpotlightActive: active !== null,
    }),
    [active, hideSpotlight, homeTriggerCount, showSpotlight, triggerHomeSpotlight]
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
