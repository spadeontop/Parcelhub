import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { FIELD_LABELS } from '../../constants/terminology';
import { MOTION_EASING } from '../common/motion';

export type ReceiptGuideProvider = 'shopee' | 'tiktok' | 'lazada';

// Keeps provider choice synced across Bad and Good steps without stale overlay closures.
let sharedGuideProvider: ReceiptGuideProvider = 'shopee';

interface ProviderGuide {
  key: ReceiptGuideProvider;
  label: string;
  goodCaption: string;
  badCaption: string;
}

const PROVIDER_GUIDES: readonly ProviderGuide[] = [
  {
    key: 'shopee',
    label: 'Shopee',
    goodCaption: `Shipping Information with courier ${FIELD_LABELS.trackingNumber} visible.`,
    badCaption: 'Order list or checkout summary without Tracking Number.',
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    goodCaption: `Shipping details with courier ${FIELD_LABELS.trackingNumber} visible.`,
    badCaption: 'Order summary without shipping details or Tracking Number.',
  },
  {
    key: 'lazada',
    label: 'Lazada',
    goodCaption: `Track Package view with courier ${FIELD_LABELS.trackingNumber} visible.`,
    badCaption: 'Order overview without Track Package or Tracking Number.',
  },
];

interface ReceiptScreenshotGuidePreviewProps {
  variant: 'bad' | 'good';
}

/**
 * Full-width zoomed receipt screenshot preview with synced Shopee / TikTok / Lazada toggle.
 * Both Bad and Good image layers stay mounted and crossfade via zIndex/opacity while the
 * frame border smoothly transitions between red (#ef4444) and emerald (#10b981).
 */
export const ReceiptScreenshotGuidePreview: React.FC<
  ReceiptScreenshotGuidePreviewProps
> = ({ variant }) => {
  const [provider, setProvider] =
    useState<ReceiptGuideProvider>(sharedGuideProvider);

  const isGood = variant === 'good';
  const goodProgress = useSharedValue(isGood ? 1 : 0);

  useEffect(() => {
    goodProgress.value = withTiming(isGood ? 1 : 0, {
      duration: 240,
      easing: MOTION_EASING.standard,
    });
  }, [goodProgress, isGood]);

  const handleSelectProvider = (next: ReceiptGuideProvider) => {
    sharedGuideProvider = next;
    setProvider(next);
  };

  const animatedFrameStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      goodProgress.value,
      [0, 1],
      ['#ef4444', '#10b981']
    ),
  }));

  const animatedGoodLayerStyle = useAnimatedStyle(() => ({
    opacity: goodProgress.value,
  }));

  const animatedBadLayerStyle = useAnimatedStyle(() => ({
    opacity: 1 - goodProgress.value,
  }));

  const activeGuide =
    PROVIDER_GUIDES.find((g) => g.key === provider) ?? PROVIDER_GUIDES[0];

  return (
    <View style={styles.container}>
      {/* Provider Segmented Toggle */}
      <View style={styles.toggleTrack}>
        {PROVIDER_GUIDES.map((item) => {
          const isActive = item.key === provider;
          return (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.75}
              onPress={() => handleSelectProvider(item.key)}
              style={[styles.togglePill, isActive && styles.togglePillActive]}
            >
              <Text
                style={[styles.toggleText, isActive && styles.toggleTextActive]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Stacked Bad + Good Image Layers with Smooth Border Color Transition */}
      <Animated.View style={[styles.imageFrame, animatedFrameStyle]}>
        <Animated.View
          style={[
            styles.mockLayer,
            { zIndex: isGood ? 1 : 2 },
            animatedBadLayerStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.mockLayer,
            { zIndex: isGood ? 2 : 1 },
            animatedGoodLayerStyle,
          ]}
        />
      </Animated.View>

      {/* Label + Concise Description directly below the image (constant height) */}
      <View style={styles.captionBlock}>
        <Text style={isGood ? styles.goodLabel : styles.badLabel}>
          {isGood ? 'Good Example' : 'Bad Example'}
        </Text>
        <Text style={styles.captionText} numberOfLines={2}>
          {isGood ? activeGuide.goodCaption : activeGuide.badCaption}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
  },
  toggleTrack: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 3,
    gap: 3,
  },
  togglePill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  togglePillActive: {
    backgroundColor: '#ffffff',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  toggleText: {
    fontFamily: 'GoogleSans-Medium',
    fontSize: 12,
    color: '#64748b',
  },
  toggleTextActive: {
    fontFamily: 'GoogleSans-Bold',
    color: '#0f172a',
  },
  imageFrame: {
    position: 'relative',
    width: '100%',
    height: 176,
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1.75,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  mockLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000000',
  },
  captionBlock: {
    marginTop: 8,
    minHeight: 36,
  },
  goodLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 12,
    color: '#059669',
  },
  badLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 12,
    color: '#dc2626',
  },
  captionText: {
    marginTop: 2,
    fontFamily: 'GoogleSans-Regular',
    fontSize: 12,
    color: '#64748b',
    lineHeight: 16,
  },
});
