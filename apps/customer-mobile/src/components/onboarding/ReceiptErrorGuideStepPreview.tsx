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
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ScreenshotSourceApp } from '../../types/api';
import { MOTION_EASING } from '../common/motion';

const SHOPEE_EXPAND_IMAGE = require('../../../assets/onboarding/receipt-guide-shopee-expand.webp');
const SHOPEE_FULL_IMAGE = require('../../../assets/onboarding/receipt-guide-shopee-full.webp');
const LAZADA_EXPAND_IMAGE = require('../../../assets/onboarding/receipt-guide-lazada-expand.webp');
const LAZADA_FULL_IMAGE = require('../../../assets/onboarding/receipt-guide-lazada-full.webp');
const TIKTOK_EXPAND_IMAGE = require('../../../assets/onboarding/receipt-guide-tiktok-expand.webp');
const TIKTOK_FULL_IMAGE = require('../../../assets/onboarding/receipt-guide-tiktok-full.webp');

export interface ReceiptErrorGuideConfig {
  readonly title: string;
  readonly description: string;
  readonly expandImage: ImageSourcePropType;
  readonly fullImage: ImageSourcePropType;
}

export const RECEIPT_ERROR_GUIDE_CONFIG: Record<
  ScreenshotSourceApp,
  ReceiptErrorGuideConfig
> = {
  shopee: {
    title: 'How to Capture Shopee Receipt',
    description: 'Expand your order details so the tracking number is visible.',
    expandImage: SHOPEE_EXPAND_IMAGE,
    fullImage: SHOPEE_FULL_IMAGE,
  },
  lazada: {
    title: 'How to Capture Lazada Receipt',
    description: 'Expand your order details so the tracking number is visible.',
    expandImage: LAZADA_EXPAND_IMAGE,
    fullImage: LAZADA_FULL_IMAGE,
  },
  tiktok: {
    title: 'How to Capture TikTok Receipt',
    description: 'Expand your order details so the tracking number is visible.',
    expandImage: TIKTOK_EXPAND_IMAGE,
    fullImage: TIKTOK_FULL_IMAGE,
  },
  unknown: {
    title: 'How to Capture Your Receipt',
    description: 'Expand your order details so the tracking number is visible.',
    expandImage: TIKTOK_EXPAND_IMAGE,
    fullImage: TIKTOK_FULL_IMAGE,
  },
};

const PHASE_LABELS = [
  '1. Tap arrow to expand',
  '2. Check tracking number',
  '3. Screenshot full order',
] as const;

const PHASE_DURATIONS_MS = [2100, 1700, 2400] as const;

const FULL_IMAGE_ASPECT = 580 / 956;
const ZOOM_HORIZONTAL_PADDING = 16;

interface ReceiptErrorGuideStepPreviewProps {
  readonly expandImage: ImageSourcePropType;
  readonly fullImage: ImageSourcePropType;
}

export const ReceiptErrorGuideStepPreview: React.FC<
  ReceiptErrorGuideStepPreviewProps
> = ({ expandImage, fullImage }) => {
  const [phase, setPhase] = useState<0 | 1 | 2>(0);
  const [frameSize, setFrameSize] = useState<{ width: number; height: number }>({
    width: 320,
    height: 288,
  });

  const renderedWidth = Math.min(
    frameSize.width,
    frameSize.height * FULL_IMAGE_ASPECT
  );
  const targetZoomScale =
    renderedWidth > 0
      ? Math.max(
          1.2,
          Math.min(
            2.2,
            (frameSize.width - ZOOM_HORIZONTAL_PADDING) / renderedWidth
          )
        )
      : 1.75;
  // Aligns the bottom edge of the zoomed image with the bottom of the frame so the Tracking number row stays centered and unclipped
  const targetZoomTranslateY = -((targetZoomScale - 1) * frameSize.height) / 2;

  const zoomScale = useSharedValue(targetZoomScale);
  const zoomTranslateY = useSharedValue(targetZoomTranslateY);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPhase((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, PHASE_DURATIONS_MS[phase]);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 1) {
      zoomScale.value = targetZoomScale;
      zoomTranslateY.value = targetZoomTranslateY;
    } else if (phase === 2) {
      zoomScale.value = withTiming(1, {
        duration: 650,
        easing: MOTION_EASING.standard,
      });
      zoomTranslateY.value = withTiming(0, {
        duration: 650,
        easing: MOTION_EASING.standard,
      });
    }
  }, [phase, targetZoomScale, targetZoomTranslateY, zoomScale, zoomTranslateY]);

  const fullImageAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: zoomTranslateY.value },
      { scale: zoomScale.value },
    ],
  }));

  return (
    <View style={styles.container}>
      <View
        style={styles.frame}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          const innerW = Math.max(1, width - 12);
          const innerH = Math.max(1, height - 12);
          if (innerW !== frameSize.width || innerH !== frameSize.height) {
            setFrameSize({ width: innerW, height: innerH });
          }
        }}
      >
        {phase === 0 ? (
          <Animated.View
            key="expand"
            entering={FadeIn.duration(220)}
            style={styles.imageWrap}
          >
            <Image
              source={expandImage}
              style={styles.image}
              resizeMode="contain"
            />
          </Animated.View>
        ) : (
          <Animated.View
            key="full"
            entering={FadeIn.duration(220)}
            style={[styles.imageWrap, fullImageAnimatedStyle]}
          >
            <Image
              source={fullImage}
              style={styles.image}
              resizeMode="contain"
            />
          </Animated.View>
        )}
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.caption}>{PHASE_LABELS[phase]}</Text>
        <View style={styles.dotsRow}>
          {([0, 1, 2] as const).map((idx) => (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.7}
              onPress={() => setPhase(idx)}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <View
                style={[
                  styles.dot,
                  phase === idx ? styles.dotActive : styles.dotInactive,
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
  },
  frame: {
    width: '100%',
    height: 300,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 6,
  },
  imageWrap: {
    width: '100%',
    height: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 2,
  },
  caption: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 16,
    backgroundColor: '#215cd4',
  },
  dotInactive: {
    width: 6,
    backgroundColor: '#cbd5e1',
  },
});
