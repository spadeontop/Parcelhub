import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { SpotlightStep } from './types';

interface SpotlightCalloutCardProps {
  step: SpotlightStep;
  /** Full overlay container width in px. */
  containerWidth: number;
  /** Full overlay container height in px. */
  containerHeight: number;
  /** Target center X in overlay-local coordinates. */
  targetCx: number;
  /** Target center Y in overlay-local coordinates. */
  targetCy: number;
  /** Final settled clear spotlight radius in px. */
  targetRadius: number;
  /** 0 -> 1 entrance/exit animation progress. */
  progress: SharedValue<number>;
  stepIndex?: number;
  totalSteps?: number;
  onPrimaryAction: () => void;
  onSkip?: () => void;
}

const HORIZONTAL_MARGIN = 20;
const MAX_CARD_WIDTH = 304;
const CARET_WIDTH = 18;
const CARET_HEIGHT = 10;
const GAP_ABOVE_SPOTLIGHT = 30;

export const SpotlightCalloutCard: React.FC<SpotlightCalloutCardProps> = ({
  step,
  containerWidth,
  containerHeight,
  targetCx,
  targetCy,
  targetRadius,
  progress,
  stepIndex = 0,
  totalSteps = 1,
  onPrimaryAction,
  onSkip,
}) => {
  const cardWidth = Math.min(MAX_CARD_WIDTH, containerWidth - HORIZONTAL_MARGIN * 2);

  // Align the card nicely toward the right-hand target while keeping clean screen margins.
  const idealLeft = targetCx - cardWidth + 40;
  const clampedLeft = Math.max(
    HORIZONTAL_MARGIN,
    Math.min(idealLeft, containerWidth - HORIZONTAL_MARGIN - cardWidth)
  );

  // Point the downward SVG caret directly at the center of the spotlighted button.
  const caretLeft = Math.max(
    24,
    Math.min(targetCx - clampedLeft - CARET_WIDTH / 2, cardWidth - 24 - CARET_WIDTH)
  );

  // Position cleanly above the spotlighted button + feathered inner halo.
  const bottomOffset = Math.max(
    24,
    containerHeight - (targetCy - targetRadius - GAP_ABOVE_SPOTLIGHT)
  );

  // Pure opacity + vertical glide (no scale shimmer on text/borders during Android fade)
  const animatedCardStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p,
      transform: [{ translateY: (1 - p) * 10 }],
    };
  });

  const isMultiStep = totalSteps > 1;
  const ctaLabel =
    step.ctaLabel ?? (isMultiStep && stepIndex < totalSteps - 1 ? 'Next' : 'Got It');
  const helperText = step.helperText ?? 'Tap + to start now';

  return (
    <Animated.View
      pointerEvents="box-none"
      needsOffscreenAlphaCompositing
      renderToHardwareTextureAndroid
      style={[
        styles.wrapper,
        {
          left: clampedLeft,
          width: cardWidth,
          bottom: bottomOffset,
        },
        animatedCardStyle,
      ]}
    >
      <View style={styles.card}>
        {/* Header Row: Clean ParcelHub Typography */}
        <View style={styles.headerRow}>
          <Text style={styles.title}>{step.title}</Text>
          {isMultiStep && (
            <Text style={styles.stepCounter}>
              {stepIndex + 1}/{totalSteps}
            </Text>
          )}
        </View>

        <Text style={styles.description}>{step.description}</Text>

        {/* Footer Action Row */}
        <View style={styles.footerRow}>
          {isMultiStep && onSkip ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onSkip}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.skipButton}
            >
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          ) : (
            <Text style={styles.helperText} numberOfLines={1}>
              {helperText}
            </Text>
          )}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onPrimaryAction}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>{ctaLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Flush SVG Caret (zero overlap with card body -> zero bleed-through during fade) */}
      <View
        pointerEvents="none"
        style={[
          styles.caretWrap,
          {
            left: caretLeft,
          },
        ]}
      >
        <Svg width={CARET_WIDTH} height={CARET_HEIGHT} viewBox="0 0 18 10">
          <Path d="M0 0 L9 9 L18 0 Z" fill="#ffffff" />
          <Path
            d="M0.7 0 L9 8.3 L17.3 0"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={1}
          />
        </Svg>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    zIndex: 30,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontFamily: 'GoogleSans-Bold',
    fontSize: 16,
    color: '#0f172a',
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  stepCounter: {
    fontFamily: 'GoogleSans-SemiBold',
    fontSize: 11.5,
    color: '#94a3b8',
  },
  description: {
    marginTop: 6,
    fontFamily: 'GoogleSans-Regular',
    fontSize: 13,
    color: '#64748b',
    lineHeight: 19,
  },
  footerRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  helperText: {
    flex: 1,
    fontFamily: 'GoogleSans-Medium',
    fontSize: 12,
    color: '#94a3b8',
  },
  skipButton: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  skipText: {
    fontFamily: 'GoogleSans-SemiBold',
    fontSize: 13,
    color: '#64748b',
  },
  primaryButton: {
    flexShrink: 0,
    minWidth: 82,
    height: 36,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 13,
    color: '#ffffff',
    includeFontPadding: false,
  },
  caretWrap: {
    position: 'absolute',
    bottom: -(CARET_HEIGHT - 1),
    width: CARET_WIDTH,
    height: CARET_HEIGHT,
  },
});
