import { Easing } from 'react-native-reanimated';

export const MOTION_DURATION = {
  tap: 75,
  screenFade: 200,
  stepSlide: 240,
  sheetOpen: 320,
  sheetClose: 300,
  modalFade: 180,
  modalSheet: 220,
  toast: 220,
} as const;

export const MOTION_EASING = {
  standard: Easing.bezier(0.22, 1, 0.36, 1),
  easeOut: Easing.out(Easing.cubic),
} as const;

export const MOTION_SPRING = {
  press: {
    damping: 15,
    stiffness: 360,
    mass: 0.55,
  },
  pop: {
    damping: 14,
    stiffness: 280,
    mass: 0.6,
  },
} as const;

export type SlideDirection = 'forward' | 'backward';
