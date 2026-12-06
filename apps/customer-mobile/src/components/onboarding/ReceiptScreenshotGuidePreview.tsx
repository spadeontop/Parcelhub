import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FIELD_LABELS } from '../../constants/terminology';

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
 * Both Bad and Good image layers stay mounted and swap purely via zIndex/opacity so
 * switching steps never triggers layout reflow or image remount flicker.
 */
export const ReceiptScreenshotGuidePreview: React.FC<
  ReceiptScreenshotGuidePreviewProps
> = ({ variant }) => {
  const [provider, setProvider] =
    useState<ReceiptGuideProvider>(sharedGuideProvider);

  const handleSelectProvider = (next: ReceiptGuideProvider) => {
    sharedGuideProvider = next;
    setProvider(next);
  };

  const activeGuide =
    PROVIDER_GUIDES.find((g) => g.key === provider) ?? PROVIDER_GUIDES[0];
  const isGood = variant === 'good';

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

      {/* Stacked Bad + Good Image Layers (switched via zIndex/opacity, zero remount) */}
      <View style={styles.imageStack}>
        <View
          style={[
            styles.mockBox,
            styles.badBox,
            { zIndex: isGood ? 1 : 2, opacity: isGood ? 0 : 1 },
          ]}
        />
        <View
          style={[
            styles.mockBox,
            styles.goodBox,
            { zIndex: isGood ? 2 : 1, opacity: isGood ? 1 : 0 },
          ]}
        />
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
  imageStack: {
    position: 'relative',
    width: '100%',
    height: 176,
    marginTop: 10,
  },
  mockBox: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
    backgroundColor: '#000000',
    borderWidth: 1.5,
  },
  goodBox: {
    borderColor: '#10b981',
  },
  badBox: {
    borderColor: '#ef4444',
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
