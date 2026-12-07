import type { ReactNode } from 'react';

export type TutorialPartId =
  | 'home'
  | 'create_order'
  | 'receipt_error_guide'
  | 'orders'
  | 'qr_pass'
  | 'alerts';

export type SpotlightShape = 'circle' | 'ellipse' | 'rect';

export type SpotlightPlacement = 'auto' | 'above' | 'below';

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
  /** Spotlight beam geometry: 'circle' for buttons/FABs, 'ellipse' for wide cards/bars. */
  shape?: SpotlightShape;
  /** Callout card anchor relative to the target ('auto' chooses above/below by screen half). */
  placement?: SpotlightPlacement;
  /** Extra clear room around the measured target element before feathering begins (px). */
  padding?: number;
  /** Optional custom vertical gap between the spotlighted target and the callout card (px). */
  calloutGap?: number;
  /** Starting spotlight radius as a multiplier of screen height/width before shrinking in. */
  startRadiusFactor?: number;
  /** Optional rich visual/interactive content rendered inside the callout body below the description. */
  renderContent?: () => ReactNode;
  /** Expands the callout card closer to full screen width for visual/screenshot steps. */
  wide?: boolean;
  /** Consecutive steps sharing a group ID keep the bubble and spotlight steady in place. */
  sameTargetGroup?: string;
  /** Called if the user taps directly on the spotlighted target itself. */
  onTargetPress?: () => void;
}

export interface SpotlightTourEntry {
  step: SpotlightStep;
  /** Resolves the target element's current window rect right before displaying this step. */
  measure: () => Promise<SpotlightTargetRect | null>;
}
