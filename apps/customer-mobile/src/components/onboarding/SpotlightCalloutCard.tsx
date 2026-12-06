import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { SpotlightStep } from './types';

interface SpotlightCalloutCardProps {
  step: SpotlightStep;
  /** Target center X in overlay-local coordinates. */
  targetCx: number;
  /** Target center Y in overlay-local coordinates. */
  targetCy: number;
  /** Final settled spotlight cutout radius in px. */
  targetRadius: number;
  /** 0 -> 1 entrance/exit animation progress. */
  progress: SharedValue<number>;
  stepIndex?: number;
  totalSteps?: number;
  onPrimaryAction: () => void;
  onSkip?: () => void;
}

const HORIZONTAL_MARGIN = 20;
const MAX_CARD_WIDTH = 312;
const CARET_SIZE = 12;
const GAP_ABOVE_RING = 20;

export const SpotlightCalloutCard: React.FC<SpotlightCalloutCardProps> = ({
  step,
  targetCx,
  targetCy,
  targetRadius,
  progress,
  stepIndex = 0,
  totalSteps = 1,
  onPrimaryAction,
  onSkip,
}) => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const cardWidth = Math.min(MAX_CARD_WIDTH, screenWidth - HORIZONTAL_MARGIN * 2);

  // Anchor card horizontally near the target while keeping safe margins on both edges.
  const idealLeft = targetCx - cardWidth + 44;
  const clampedLeft = Math.max(
    HORIZONTAL_MARGIN,
    Math.min(idealLeft, screenWidth - HORIZONTAL_MARGIN - cardWidth)
  );

  // Align the downward caret directly over the target center X.
  const caretLeft = Math.max(
    24,
    Math.min(targetCx - clampedLeft - CARET_SIZE / 2, cardWidth - 24 - CARET_SIZE)
  );

  // Position the card directly above the spotlight cutout ring.
  const bottomOffset = Math.max(
    24,
    screenHeight - (targetCy - targetRadius - GAP_ABOVE_RING)
  );

  const animatedCardStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p,
      transform: [
        { translateY: (1 - p) * 14 },
        { scale: 0.94 + p * 0.06 },
      ],
    };
  });

  const isMultiStep = totalSteps > 1;
  const ctaLabel =
    step.ctaLabel ?? (isMultiStep && stepIndex < totalSteps - 1 ? 'Next' : 'Got It');

  return (
    <Animated.View
      pointerEvents="box-none"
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
        {/* Top Row: Eyebrow Badge + Optional Step Counter */}
        <View style={styles.topRow}>
          {step.badge ? (
            <View style={styles.badgePill}>
              <View style={styles.badgeDot} />
              <Text style={styles.badgeText}>{step.badge}</Text>
            </View>
          ) : (
            <View />
          )}

          {isMultiStep && (
            <Text style={styles.stepCounter}>
              {stepIndex + 1} / {totalSteps}
            </Text>
          )}
        </View>

        {/* Title & Copy */}
        <Text style={styles.title}>{step.title}</Text>
        <Text style={styles.description}>{step.description}</Text>

        {/* Footer Actions */}
        <View style={styles.footerRow}>
          {isMultiStep && onSkip ? (
            <Pressable
              onPress={onSkip}
              hitSlop={8}
              style={({ pressed }) => [
                styles.skipButton,
                pressed && styles.pressedSubtle,
              ]}
            >
              <Text style={styles.skipText}>Skip</Text>
            </Pressable>
          ) : (
            <Text style={styles.hintText}>Or tap + to start now</Text>
          )}

          <Pressable
            onPress={onPrimaryAction}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.primaryButtonPressed,
            ]}
          >
            <Text style={styles.primaryButtonText}>{ctaLabel}</Text>
          </Pressable>
        </View>
      </View>

      {/* Downward Caret Aimed at the Spotlighted Button */}
      <View
        pointerEvents="none"
        style={[
          styles.caret,
          {
            left: caretLeft,
          },
        ]}
      />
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
    paddingBottom: 15,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 28,
    elevation: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563eb',
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: '#2563eb',
    textTransform: 'uppercase',
  },
  stepCounter: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94a3b8',
  },
  title: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 22,
  },
  description: {
    marginTop: 5,
    fontSize: 13,
    fontWeight: '400',
    color: '#475569',
    lineHeight: 19,
  },
  footerRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  hintText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94a3b8',
    flexShrink: 1,
  },
  skipButton: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  pressedSubtle: {
    opacity: 0.65,
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  caret: {
    position: 'absolute',
    bottom: -(CARET_SIZE / 2),
    width: CARET_SIZE,
    height: CARET_SIZE,
    backgroundColor: '#ffffff',
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e2e8f0',
    transform: [{ rotate: '45deg' }],
  },
});
