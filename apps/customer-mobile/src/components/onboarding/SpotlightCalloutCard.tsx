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
const MAX_CARD_WIDTH = 308;
const CARET_WIDTH = 18;
const CARET_HEIGHT = 10;
const GAP_ABOVE_SPOTLIGHT = 30;

// Offscreen-compositing bleed padding so rounded corners, shadow, and caret are NEVER clipped.
const BLEED_X = 14;
const BLEED_TOP = 12;
const BLEED_BOTTOM = 18;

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
    26,
    Math.min(targetCx - clampedLeft - CARET_WIDTH / 2, cardWidth - 26 - CARET_WIDTH)
  );

  // Position cleanly above the spotlighted button + feathered inner halo.
  const bottomOffset = Math.max(
    24,
    containerHeight - (targetCy - targetRadius - GAP_ABOVE_SPOTLIGHT)
  );

  // Pure opacity + subtle vertical glide (zero text/border shimmer)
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
      style={[
        styles.wrapper,
        {
          left: clampedLeft - BLEED_X,
          width: cardWidth + BLEED_X * 2,
          bottom: bottomOffset - BLEED_BOTTOM,
          paddingHorizontal: BLEED_X,
          paddingTop: BLEED_TOP,
          paddingBottom: BLEED_BOTTOM,
        },
        animatedCardStyle,
      ]}
    >
      <View style={styles.cardAnchor}>
        {/* Outer shadow surface separated from inner overflow-hidden radius to prevent Android corner clipping */}
        <View style={styles.shadowShell}>
          <View style={styles.cardClip}>
            {/* Body Section */}
            <View style={styles.bodySection}>
              <View style={styles.iconTile}>
                <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M12 5v14M5 12h14"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                </Svg>
              </View>

              <View style={styles.copyColumn}>
                <View style={styles.titleRow}>
                  <Text style={styles.title}>{step.title}</Text>
                  {isMultiStep && (
                    <Text style={styles.stepCounter}>
                      {stepIndex + 1}/{totalSteps}
                    </Text>
                  )}
                </View>

                <Text style={styles.description}>{step.description}</Text>
              </View>
            </View>

            {/* Soft Tinted Action Footer Tray (flows seamlessly into the caret below) */}
            <View style={styles.footerTray}>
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
        </View>

        {/* Flush SVG Caret matched to footerTray (#f8fafc) */}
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
            <Path d="M0 0 L9 9 L18 0 Z" fill="#f8fafc" />
            <Path
              d="M0.7 0 L9 8.3 L17.3 0"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth={1}
            />
          </Svg>
        </View>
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
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    backgroundColor: '#ffffff',
  },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  copyColumn: {
    flex: 1,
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
    marginTop: 4,
    fontFamily: 'GoogleSans-Regular',
    fontSize: 12.5,
    color: '#64748b',
    lineHeight: 18.5,
  },
  footerTray: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderTopColor: '#eef2f6',
  },
  helperText: {
    flex: 1,
    fontFamily: 'GoogleSans-Medium',
    fontSize: 12,
    color: '#64748b',
  },
  skipButton: {
    paddingVertical: 5,
    paddingHorizontal: 4,
  },
  skipText: {
    fontFamily: 'GoogleSans-SemiBold',
    fontSize: 12.5,
    color: '#64748b',
  },
  primaryButton: {
    flexShrink: 0,
    minWidth: 76,
    height: 34,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 12.5,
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
