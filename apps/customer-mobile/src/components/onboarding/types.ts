export interface SpotlightTargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpotlightStep {
  id: string;
  title: string;
  description: string;
  ctaLabel?: string;
  helperText?: string;
  /** Extra clear radial room around the measured target element before feathering begins (px). */
  padding?: number;
  /** Starting spotlight radius as a multiplier of screen height/width before shrinking in. */
  startRadiusFactor?: number;
  /** Called if the user taps directly on the spotlighted target itself. */
  onTargetPress?: () => void;
}
