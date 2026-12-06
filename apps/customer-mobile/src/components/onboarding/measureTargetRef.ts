import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import type { SpotlightTargetRect } from './types';

/**
 * Measures a `collapsable={false}` View ref in window coordinates for Spotlight tours.
 * Resolves `null` if the ref is unmounted or has zero dimensions.
 */
export function measureTargetRef(
  ref: RefObject<ComponentRef<typeof View> | null>
): Promise<SpotlightTargetRect | null> {
  return new Promise((resolve) => {
    const node = ref.current;
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        resolve({ x, y, width, height });
      } else {
        resolve(null);
      }
    });
  });
}
