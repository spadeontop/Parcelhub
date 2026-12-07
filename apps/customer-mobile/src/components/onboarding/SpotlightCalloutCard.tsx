import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  LinearTransition,
  SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { MOTION_EASING } from '../common/motion';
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
  /** Settled vertical clear half-extent of the spotlight in px. */
  targetRadiusY: number;
  /** 0 -> 1 entrance/exit animation progress. */
  progress: SharedValue<number>;
  stepIndex?: number;
  totalSteps?: number;
  onPrimaryAction: () => void;
  onPrev?: () => void;
  onSkip?: () => void;
}

const HORIZONTAL_MARGIN = 20;
const WIDE_HORIZONTAL_MARGIN = 12;
const MAX_CARD_WIDTH = 308;
const MAX_WIDE_CARD_WIDTH = 420;
const CARET_WIDTH = 18;
const CARET_HEIGHT = 10;
const GAP_CIRCLE = 30;
const GAP_ELLIPSE = 18;

// Offscreen-compositing bleed padding so rounded corners, shadow, and caret are NEVER clipped.
const BLEED_X = 14;
const BLEED_TOP = 18;
const BLEED_BOTTOM = 18;

const CARD_LAYOUT_TRANSITION = LinearTransition.duration(220).easing(
  MOTION_EASING.standard
);

export const SpotlightCalloutCard: React.FC<SpotlightCalloutCardProps> = ({
  step,
  containerWidth,
  containerHeight,
  targetCx,
  targetCy,
  targetRadiusY,
  progress,
  stepIndex = 0,
  totalSteps = 1,
  onPrimaryAction,
  onPrev,
  onSkip,
}) => {
  const horizontalMargin = step.wide ? WIDE_HORIZONTAL_MARGIN : HORIZONTAL_MARGIN;
  const maxCardWidth = step.wide ? MAX_WIDE_CARD_WIDTH : MAX_CARD_WIDTH;
  const cardWidth = Math.min(maxCardWidth, containerWidth - horizontalMargin * 2);

  // Resolve above vs below placement automatically based on target's vertical position
  const resolvedPlacement: 'above' | 'below' =
    step.placement === 'above' || step.placement === 'below'
      ? step.placement
      : targetCy < containerHeight * 0.52
        ? 'below'
        : 'above';

  // Center card under/over target while clamping cleanly within horizontal screen margins
  const idealLeft = targetCx - cardWidth / 2;
  const clampedLeft = Math.max(
    horizontalMargin,
    Math.min(idealLeft, containerWidth - horizontalMargin - cardWidth)
  );

  // Point the SVG caret directly at the center of the spotlighted target
  const caretLeft = Math.max(
    26,
    Math.min(targetCx - clampedLeft - CARET_WIDTH / 2, cardWidth - 26 - CARET_WIDTH)
  );

  const gap =
    step.calloutGap ??
    (step.shape === 'rect' || step.shape === 'ellipse' ? GAP_ELLIPSE : GAP_CIRCLE);

  const verticalPositionStyle =
    resolvedPlacement === 'below'
      ? {
          top:
            Math.min(
              containerHeight - 180,
              Math.max(24, targetCy + targetRadiusY + gap)
            ) - BLEED_TOP,
        }
      : {
          bottom:
            Math.max(
              24,
              containerHeight - (targetCy - targetRadiusY - gap)
            ) - BLEED_BOTTOM,
        };

  // Pure opacity + subtle vertical glide away from target (zero text/border shimmer)
  const slideDirection = resolvedPlacement === 'below' ? -10 : 10;
  const animatedCardStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p,
      transform: [{ translateY: (1 - p) * slideDirection }],
    };
  });

  const isMultiStep = totalSteps > 1;
  const isLastStep = stepIndex >= totalSteps - 1;
  const ctaLabel = step.ctaLabel ?? (isMultiStep && !isLastStep ? 'Next' : 'Got It');
  const helperText = step.helperText ?? 'Tap + to start';

  return (
    <Animated.View
      pointerEvents="box-none"
      needsOffscreenAlphaCompositing
      style={[
        styles.wrapper,
        {
          left: clampedLeft - BLEED_X,
          width: cardWidth + BLEED_X * 2,
          paddingHorizontal: BLEED_X,
          paddingTop: BLEED_TOP,
          paddingBottom: BLEED_BOTTOM,
        },
        verticalPositionStyle,
        animatedCardStyle,
      ]}
    >
      <View style={styles.cardAnchor}>
        {/* Upward SVG Caret matched to white bodySection when placed below target */}
        {resolvedPlacement === 'below' && (
          <View
            pointerEvents="none"
            style={[
              styles.caretWrapTop,
              {
                left: caretLeft,
              },
            ]}
          >
            <Svg width={CARET_WIDTH} height={CARET_HEIGHT} viewBox="0 0 18 10">
              <Path d="M0 10 L9 1 L18 10 Z" fill="#ffffff" />
              <Path
                d="M0.7 10 L9 1.7 L17.3 10"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth={1}
              />
            </Svg>
          </View>
        )}

        {/* Outer shadow surface separated from inner overflow-hidden radius to prevent Android corner clipping */}
        <Animated.View layout={CARD_LAYOUT_TRANSITION} style={styles.shadowShell}>
          <Animated.View layout={CARD_LAYOUT_TRANSITION} style={styles.cardClip}>
            {/* Pure Typography Body Section (no icons, no pills) */}
            <View style={styles.bodySection}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>{step.title}</Text>
                {isMultiStep && (
                  <Text style={styles.stepCounter}>
                    {stepIndex + 1}/{totalSteps}
                  </Text>
                )}
              </View>

              <Text style={styles.description}>{step.description}</Text>

              {step.renderContent ? step.renderContent() : null}
            </View>

            {/* Soft Tinted Footer Tray with Borderless Primary Blue Action */}
            <View style={styles.footerTray}>
              {isMultiStep && onSkip ? (
                <TouchableOpacity
                  activeOpacity={0.65}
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

              <View style={styles.rightActions}>
                {isMultiStep && stepIndex > 0 && onPrev && (
                  <TouchableOpacity
                    activeOpacity={0.65}
                    onPress={onPrev}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={styles.backActionButton}
                  >
                    <Text style={styles.backActionText}>Back</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  activeOpacity={0.65}
                  onPress={onPrimaryAction}
                  hitSlop={{ top: 8, bottom: 8, left: 10, right: 10 }}
                  style={styles.subtleActionButton}
                >
                  <Text style={styles.subtleActionText}>{ctaLabel}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </Animated.View>

        {/* Downward SVG Caret matched to footerTray (#f8fafc) when placed above target */}
        {resolvedPlacement === 'above' && (
          <View
            pointerEvents="none"
            style={[
              styles.caretWrapBottom,
              {
                left: caretLeft,
              },
            ]}
          >
            <Svg width={CARET_WIDTH} height={CARET_HEIGHT} viewBox="0 0 18 10">
              <Path d="M0 0 L9 9 L18 0 Z" fill="#f8fafc" />
              <Path
                d="M0.7 0 L9 8.3 L17.3 0"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth={1}
              />
            </Svg>
          </View>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    zIndex: 30,
  },
  cardAnchor: {
    position: 'relative',
  },
  shadowShell: {
    borderRadius: 20,
    backgroundColor: '#ffffff',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 7,
  },
  cardClip: {
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  bodySection: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: '#ffffff',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontFamily: 'GoogleSans-Bold',
    fontSize: 15.5,
    color: '#0f172a',
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  stepCounter: {
    fontFamily: 'GoogleSans-SemiBold',
    fontSize: 11.5,
    color: '#94a3b8',
  },
  description: {
    marginTop: 5,
    fontFamily: 'GoogleSans-Regular',
    fontSize: 13,
    color: '#64748b',
    lineHeight: 19,
  },
  footerTray: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderTopColor: '#eef2f6',
  },
  helperText: {
    flex: 1,
    fontFamily: 'GoogleSans-Regular',
    fontSize: 12,
    color: '#94a3b8',
  },
  skipButton: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  skipText: {
    fontFamily: 'GoogleSans-Medium',
    fontSize: 12.5,
    color: '#94a3b8',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flexShrink: 0,
  },
  backActionButton: {
    flexShrink: 0,
    paddingHorizontal: 4,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backActionText: {
    fontFamily: 'GoogleSans-SemiBold',
    fontSize: 13,
    color: '#64748b',
    includeFontPadding: false,
  },
  subtleActionButton: {
    flexShrink: 0,
    paddingHorizontal: 4,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtleActionText: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 13,
    color: '#2563eb',
    includeFontPadding: false,
  },
  caretWrapTop: {
    position: 'absolute',
    top: -(CARET_HEIGHT - 1),
    width: CARET_WIDTH,
    height: CARET_HEIGHT,
    zIndex: 5,
  },
  caretWrapBottom: {
    position: 'absolute',
    bottom: -(CARET_HEIGHT - 1),
    width: CARET_WIDTH,
    height: CARET_HEIGHT,
    zIndex: 5,
  },
});
