import React, { useEffect, useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { FIELD_LABELS } from '../../constants/terminology';
import { MOTION_EASING } from '../common/motion';

const SAMPLE_GOOD_IMAGE = require('../../../assets/onboarding/receipt-sample-good.webp');
const SAMPLE_BAD_IMAGE = require('../../../assets/onboarding/receipt-sample-bad.webp');

export type ReceiptGuideProvider = 'shopee' | 'tiktok' | 'lazada';

// Keeps provider choice synced across Bad and Good steps within the same tour run.
let sharedGuideProvider: ReceiptGuideProvider = 'shopee';

export function resetReceiptGuideProvider(): void {
  sharedGuideProvider = 'shopee';
}

interface ProviderGuide {
  key: ReceiptGuideProvider;
  label: string;
  goodCaption: string;
  badCaption: string;
  goodImage: ImageSourcePropType;
  badImage: ImageSourcePropType;
}

const PROVIDER_GUIDES: readonly ProviderGuide[] = [
  {
    key: 'shopee',
    label: 'Shopee',
    goodCaption: `Shipping Information with courier ${FIELD_LABELS.trackingNumber} visible.`,
    badCaption: 'Order number or summary without Tracking Number.',
    goodImage: SAMPLE_GOOD_IMAGE,
    badImage: SAMPLE_BAD_IMAGE,
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    goodCaption: `Shipping details with courier ${FIELD_LABELS.trackingNumber} visible.`,
    badCaption: 'Order number or summary without Tracking Number.',
    goodImage: SAMPLE_GOOD_IMAGE,
    badImage: SAMPLE_BAD_IMAGE,
  },
  {
    key: 'lazada',
    label: 'Lazada',
    goodCaption: `Track Package view with courier ${FIELD_LABELS.trackingNumber} visible.`,
    badCaption: 'Order number or overview without Tracking Number.',
    goodImage: SAMPLE_GOOD_IMAGE,
    badImage: SAMPLE_BAD_IMAGE,
  },
];

interface ReceiptScreenshotGuidePreviewProps {
  variant: 'bad' | 'good';
}

/**
 * Borderless full-width zoomed receipt screenshot preview with synced Shopee / TikTok / Lazada
 * toggle. Both Bad and Good image layers stay mounted and crossfade smoothly via zIndex/opacity.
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
      duration: 220,
      easing: MOTION_EASING.standard,
    });
  }, [goodProgress, isGood]);

  const handleSelectProvider = (next: ReceiptGuideProvider) => {
    sharedGuideProvider = next;
    setProvider(next);
  };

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

      {/* Borderless Z-Stacked Bad + Good Compressed WebP Previews */}
      <View style={styles.imageFrame}>
        <Animated.View
          style={[
            styles.imageLayer,
            { zIndex: isGood ? 1 : 2 },
            animatedBadLayerStyle,
          ]}
        >
          <Image
            source={activeGuide.badImage}
            style={styles.sampleImage}
            resizeMode="contain"
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.imageLayer,
            { zIndex: isGood ? 2 : 1 },
            animatedGoodLayerStyle,
          ]}
        >
          <Image
            source={activeGuide.goodImage}
            style={styles.sampleImage}
            resizeMode="contain"
          />
        </Animated.View>
      </View>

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
    height: 152,
    marginTop: 10,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  imageLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sampleImage: {
    width: '100%',
    height: '100%',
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
