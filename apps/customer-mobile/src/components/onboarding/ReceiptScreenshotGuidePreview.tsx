import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FIELD_LABELS } from '../../constants/terminology';

export type ReceiptGuideProvider = 'shopee' | 'tiktok' | 'lazada';

// Keeps provider choice synced across Step 1 (Bad) and Step 2 (Good) without stale overlay closures.
let sharedGuideProvider: ReceiptGuideProvider = 'shopee';

interface ProviderGuide {
  key: ReceiptGuideProvider;
  label: string;
  pathHint: string;
  goodCaption: string;
  badCaption: string;
}

const PROVIDER_GUIDES: readonly ProviderGuide[] = [
  {
    key: 'shopee',
    label: 'Shopee',
    pathHint: 'Me → To Receive → Order → Shipping Information',
    goodCaption: `Courier ${FIELD_LABELS.trackingNumber} clearly visible`,
    badCaption: 'Order list or checkout summary only',
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    pathHint: 'Profile → Your Orders → Order → Shipping details',
    goodCaption: `Courier ${FIELD_LABELS.trackingNumber} clearly visible`,
    badCaption: 'Order summary without shipping details',
  },
  {
    key: 'lazada',
    label: 'Lazada',
    pathHint: 'Account → To Receive → Order → Track Package',
    goodCaption: `Courier ${FIELD_LABELS.trackingNumber} clearly visible`,
    badCaption: 'Order overview without Track Package view',
  },
];

interface ReceiptScreenshotGuidePreviewProps {
  variant: 'bad' | 'good';
}

/**
 * Full-width zoomed receipt screenshot preview with synced Shopee / TikTok / Lazada toggle.
 * Shown as two consecutive steps (Bad first, then Good) so users always see both even when
 * tapping Next rapidly. Uses a blank black placeholder box ready for real cropped screenshots.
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

      {/* Full-Width Zoomed Screenshot Sample */}
      <View style={styles.sampleSection}>
        <View style={styles.headerRow}>
          <Text style={isGood ? styles.goodLabel : styles.badLabel}>
            {isGood ? 'Good Example' : 'Bad Example'}
          </Text>
          <Text style={styles.captionText} numberOfLines={1}>
            {isGood ? activeGuide.goodCaption : activeGuide.badCaption}
          </Text>
        </View>

        <View
          style={[styles.mockBox, isGood ? styles.goodBox : styles.badBox]}
        />

        {isGood && (
          <Text style={styles.pathHint} numberOfLines={2}>
            {activeGuide.pathHint}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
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
  sampleSection: {
    marginTop: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  goodLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11.5,
    color: '#059669',
    flexShrink: 0,
  },
  badLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11.5,
    color: '#dc2626',
    flexShrink: 0,
  },
  captionText: {
    flex: 1,
    textAlign: 'right',
    fontFamily: 'GoogleSans-Regular',
    fontSize: 11,
    color: '#64748b',
  },
  mockBox: {
    width: '100%',
    height: 124,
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
  pathHint: {
    marginTop: 8,
    fontFamily: 'GoogleSans-Medium',
    fontSize: 11,
    color: '#475569',
    lineHeight: 15,
  },
});
