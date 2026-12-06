import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FIELD_LABELS } from '../../constants/terminology';

type ProviderKey = 'shopee' | 'tiktok' | 'lazada';

interface ProviderGuide {
  key: ProviderKey;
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
    goodCaption: `Shows ${FIELD_LABELS.trackingNumber}`,
    badCaption: 'Order list only',
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    pathHint: 'Profile → Your Orders → Order → Shipping details',
    goodCaption: `Shows ${FIELD_LABELS.trackingNumber}`,
    badCaption: 'Summary page only',
  },
  {
    key: 'lazada',
    label: 'Lazada',
    pathHint: 'Account → To Receive → Order → Track Package',
    goodCaption: `Shows ${FIELD_LABELS.trackingNumber}`,
    badCaption: 'Checkout view only',
  },
];

/**
 * Interactive Good vs. Bad zoomed receipt screenshot preview with provider toggle
 * (Shopee, TikTok, Lazada) for the New Order onboarding tutorial.
 * Uses blank black placeholder boxes ready to be swapped with real cropped screenshots.
 */
export const ReceiptScreenshotGuidePreview: React.FC = () => {
  const [selectedProvider, setSelectedProvider] = useState<ProviderKey>('shopee');
  const activeGuide =
    PROVIDER_GUIDES.find((g) => g.key === selectedProvider) ?? PROVIDER_GUIDES[0];

  return (
    <View style={styles.container}>
      {/* Provider Segmented Toggle */}
      <View style={styles.toggleTrack}>
        {PROVIDER_GUIDES.map((provider) => {
          const isActive = provider.key === selectedProvider;
          return (
            <TouchableOpacity
              key={provider.key}
              activeOpacity={0.75}
              onPress={() => setSelectedProvider(provider.key)}
              style={[styles.togglePill, isActive && styles.togglePillActive]}
            >
              <Text
                style={[styles.toggleText, isActive && styles.toggleTextActive]}
                numberOfLines={1}
              >
                {provider.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Side-by-Side Zoomed Screenshot Comparison (Good vs. Bad Mock Boxes) */}
      <View style={styles.compareRow}>
        <View style={styles.sampleCol}>
          <View style={styles.badgeRow}>
            <Text style={styles.goodLabel}>Good</Text>
          </View>
          <View style={[styles.mockBox, styles.goodBox]} />
          <Text style={styles.captionText} numberOfLines={1}>
            {activeGuide.goodCaption}
          </Text>
        </View>

        <View style={styles.sampleCol}>
          <View style={styles.badgeRow}>
            <Text style={styles.badLabel}>Bad</Text>
          </View>
          <View style={[styles.mockBox, styles.badBox]} />
          <Text style={styles.captionText} numberOfLines={1}>
            {activeGuide.badCaption}
          </Text>
        </View>
      </View>

      {/* Provider Navigation Path Hint */}
      <Text style={styles.pathHint} numberOfLines={2}>
        {activeGuide.pathHint}
      </Text>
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
  compareRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  sampleCol: {
    flex: 1,
  },
  badgeRow: {
    marginBottom: 4,
  },
  goodLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11.5,
    color: '#059669',
  },
  badLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11.5,
    color: '#dc2626',
  },
  mockBox: {
    width: '100%',
    height: 82,
    borderRadius: 10,
    backgroundColor: '#000000',
    borderWidth: 1.5,
  },
  goodBox: {
    borderColor: '#10b981',
  },
  badBox: {
    borderColor: '#ef4444',
  },
  captionText: {
    marginTop: 5,
    fontFamily: 'GoogleSans-Regular',
    fontSize: 11,
    color: '#64748b',
  },
  pathHint: {
    marginTop: 8,
    fontFamily: 'GoogleSans-Medium',
    fontSize: 11,
    color: '#475569',
    lineHeight: 15,
  },
});
