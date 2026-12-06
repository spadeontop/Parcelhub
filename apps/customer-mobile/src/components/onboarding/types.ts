export interface SpotlightTargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpotlightStep {
  id: string;
  badge?: string;
  title: string;
  description: string;
  ctaLabel?: string;
  /** Extra radial breathing room around the measured target element (px). */
  padding?: number;
  /** Starting spotlight radius as a multiplier of screen diagonal/height before shrinking in. */
  startRadiusFactor?: number;
  /** Called if the user taps directly on the spotlighted target itself. */
  onTargetPress?: () => void;
}
