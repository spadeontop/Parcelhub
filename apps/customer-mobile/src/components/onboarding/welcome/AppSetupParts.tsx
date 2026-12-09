import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, MapPin } from 'lucide-react-native';
import { HUB_INFO } from '../../../constants/terminology';
import {
  LAZADA_ADDRESS_FRAMES,
  LAZADA_RECEIPT_FRAMES,
  ScreenshotWalkthrough,
  SHOPEE_ADDRESS_FRAMES,
  SHOPEE_RECEIPT_FRAMES,
  TIKTOK_ADDRESS_FRAMES,
  TIKTOK_RECEIPT_FRAMES,
} from './ScreenshotWalkthrough';
import type { ShopAppId } from './types';

export type GuidedShopAppId = Exclude<ShopAppId, 'other'>;

const SHOP_LOGOS: Record<GuidedShopAppId, ImageSourcePropType> = {
  shopee: require('../../../../assets/images/shop-logos/shopee.png'),
  lazada: require('../../../../assets/images/shop-logos/lazada.png'),
  tiktok: require('../../../../assets/images/shop-logos/tiktok-shop.png'),
};

export interface GuidedAppConfig {
  readonly id: GuidedShopAppId;
  readonly label: string;
  readonly accentColor: string;
  readonly sampleTracking: string;
  readonly introDescription: string;
  readonly addressTip: string;
  readonly receiptTip: string;
}

export const GUIDED_APP_CONFIG: Record<GuidedShopAppId, GuidedAppConfig> = {
  shopee: {
    id: 'shopee',
    label: 'Shopee',
    accentColor: '#EE4D2D',
    sampleTracking: 'SPXPH0482910',
    introDescription:
      'Two quick steps so your Shopee orders land smoothly at ParcelHub.',
    addressTip:
      'Set our hub as your delivery address so we can receive your orders.',
    receiptTip:
      'Expand Shipping Info so the tracking number shows, then screenshot.',
  },
  lazada: {
    id: 'lazada',
    label: 'Lazada',
    accentColor: '#0F146D',
    sampleTracking: 'LEXPH9031842',
    introDescription:
      'Two quick steps so your Lazada orders land smoothly at ParcelHub.',
    addressTip:
      'Set our hub as your delivery address so we can receive your orders.',
    receiptTip:
      'Expand the shipping arrow so the tracking number shows, then screenshot.',
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok Shop',
    accentColor: '#111827',
    sampleTracking: 'JNT772019485',
    introDescription:
      'Two quick steps so your TikTok Shop orders land smoothly at ParcelHub.',
    addressTip:
      'Set our hub as your delivery address so we can receive your orders.',
    receiptTip:
      'Tap the Total arrow to reveal the tracking number, then screenshot.',
  },
};

export function extractGuidedShopApps(
  selectedApps: readonly ShopAppId[]
): GuidedShopAppId[] {
  return selectedApps.filter(
    (app): app is GuidedShopAppId => app !== 'other'
  );
}

export function AppSwitcherPills({
  guidedApps,
  activeApp,
  onBrand = false,
  onSelectApp,
}: {
  readonly guidedApps: readonly GuidedShopAppId[];
  readonly activeApp: GuidedShopAppId;
  readonly onBrand?: boolean;
  readonly onSelectApp: (app: GuidedShopAppId) => void;
}) {
  if (guidedApps.length <= 1) return null;

  return (
    <View style={styles.appPillsRow}>
      {guidedApps.map((appId) => {
        const item = GUIDED_APP_CONFIG[appId];
        const isActive = appId === activeApp;
        return (
          <Pressable
            key={appId}
            onPress={() => onSelectApp(appId)}
            hitSlop={4}
          >
            {({ pressed }) => (
              <View
                style={[
                  styles.appPill,
                  onBrand && styles.appPillOnBrand,
                  isActive &&
                    (onBrand
                      ? styles.appPillOnBrandActive
                      : {
                          backgroundColor: '#FFFFFF',
                          borderColor: item.accentColor,
                        }),
                  pressed && !isActive && styles.pressedSoft,
                ]}
              >
                <Text
                  style={[
                    styles.appPillText,
                    onBrand && styles.appPillTextOnBrand,
                    isActive && {
                      color: item.accentColor,
                      fontFamily: 'GoogleSans-Bold',
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Brand hero intro scene for Slide 0 of SetupCarousel:
 * Floating white logo badge with subtle pulsing halo rings, matching WelcomeHeroScene.
 */
export function SetupHeroScene({
  active,
  config,
}: {
  readonly active: boolean;
  readonly config: GuidedAppConfig;
}) {
  const floatVal = useSharedValue(0);
  const pulseVal = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      floatVal.value = 0;
      pulseVal.value = 0;
      return;
    }

    floatVal.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    pulseVal.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.out(Easing.cubic) }),
        withTiming(0, { duration: 0 })
      ),
      -1,
      false
    );
  }, [active, floatVal, pulseVal]);

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(floatVal.value, [0, 1], [0, -8]) },
      { scale: interpolate(floatVal.value, [0, 0.5, 1], [1, 1.02, 1]) },
    ],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulseVal.value, [0, 0.2, 1], [0, 0.35, 0]),
    transform: [{ scale: interpolate(pulseVal.value, [0, 1], [0.88, 1.38]) }],
  }));

  return (
    <View style={styles.sceneCanvas}>
      <Animated.View style={[styles.heroPulseRing, ringStyle]} />
      <Animated.View style={[styles.heroLogoCard, badgeStyle]}>
        <Image
          source={SHOP_LOGOS[config.id]}
          style={styles.heroLogoImage}
          resizeMode="contain"
        />
      </Animated.View>
    </View>
  );
}

export function CopyHubAddressAction() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(`${HUB_INFO.name}, ${HUB_INFO.address}`);
      setCopied(true);
    } catch {
      // Clipboard write failed silently.
    }
  };

  return (
    <Pressable
      onPress={handleCopy}
      hitSlop={8}
      accessibilityLabel="Copy ParcelHub address"
      style={styles.copyActionWrap}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.copyActionPill,
            copied && styles.copyActionPillCopied,
            pressed && styles.pressedSoft,
          ]}
        >
          {copied ? (
            <Check size={14} color="#059669" strokeWidth={2.6} />
          ) : (
            <Copy size={14} color="#215cd4" strokeWidth={2.3} />
          )}
          <Text
            style={[
              styles.copyActionText,
              copied && styles.copyActionTextCopied,
            ]}
          >
            {copied ? 'Hub address copied' : 'Copy hub address'}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * Flat Kurzgesagt-style Reanimated scene:
 * Phone mockup in the selected shop app's accent color with ParcelHub's pin
 * dropping into the delivery address slot.
 */
function FallbackHubAddressMockup({
  active,
  config,
}: {
  readonly active: boolean;
  readonly config: GuidedAppConfig;
}) {
  const floatVal = useSharedValue(0);
  const pasteVal = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      floatVal.value = 0;
      pasteVal.value = 0;
      return;
    }

    floatVal.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    pasteVal.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 100 }),
        withDelay(
          250,
          withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) })
        ),
        withDelay(1800, withTiming(0, { duration: 400 }))
      ),
      -1,
      false
    );
  }, [active, floatVal, pasteVal]);

  const phoneStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(floatVal.value, [0, 1], [0, -5]) }],
  }));

  const cardSnapStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pasteVal.value, [0, 0.35, 1], [0.25, 1, 1]),
    transform: [
      { translateY: interpolate(pasteVal.value, [0, 1], [-10, 0]) },
      { scale: interpolate(pasteVal.value, [0, 0.7, 1], [0.94, 1.02, 1]) },
    ],
  }));

  const checkBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pasteVal.value, [0.55, 1], [0, 1]),
    transform: [
      { scale: interpolate(pasteVal.value, [0.55, 0.85, 1], [0.4, 1.15, 1]) },
    ],
  }));

  return (
    <Animated.View style={[styles.phoneShell, phoneStyle]}>
      {/* App Header Bar */}
      <View
        style={[
          styles.phoneHeader,
          { backgroundColor: config.accentColor },
        ]}
      >
        <View style={styles.phoneHeaderDot} />
        <Text style={styles.phoneHeaderLabel}>{config.label}</Text>
      </View>

      {/* Address Slot */}
      <View style={styles.phoneBody}>
        <Text style={styles.slotCaption}>DELIVERY ADDRESS</Text>

        <Animated.View style={[styles.addressSlot, cardSnapStyle]}>
          <View style={styles.slotPin}>
            <MapPin size={14} color="#215cd4" strokeWidth={2.5} />
          </View>
          <View style={styles.slotLines}>
            <Text numberOfLines={1} style={styles.slotTitle}>
              {HUB_INFO.name}
            </Text>
            <Text numberOfLines={1} style={styles.slotSub}>
              {HUB_INFO.address}
            </Text>
          </View>
          <Animated.View style={[styles.slotCheck, checkBadgeStyle]}>
            <Check size={10} color="#FFFFFF" strokeWidth={3} />
          </Animated.View>
        </Animated.View>

        <View style={styles.skeletonBarWide} />
        <View style={styles.skeletonBarShort} />
      </View>
    </Animated.View>
  );
}

export function HubAddressScene({
  active,
  config,
}: {
  readonly active: boolean;
  readonly config: GuidedAppConfig;
}) {
  return (
    <View style={styles.sceneCanvas}>
      {config.id === 'tiktok' ? (
        <ScreenshotWalkthrough
          active={active}
          frames={TIKTOK_ADDRESS_FRAMES}
        />
      ) : config.id === 'shopee' ? (
        <ScreenshotWalkthrough
          active={active}
          frames={SHOPEE_ADDRESS_FRAMES}
        />
      ) : config.id === 'lazada' ? (
        <ScreenshotWalkthrough
          active={active}
          frames={LAZADA_ADDRESS_FRAMES}
        />
      ) : (
        <FallbackHubAddressMockup active={active} config={config} />
      )}
    </View>
  );
}

/**
 * Flat Kurzgesagt-style Reanimated scene:
 * Phone mockup showing order card expanding to reveal the tracking number bar,
 * followed by a crisp screenshot viewfinder + shutter flash.
 */
function FallbackReceiptMockup({
  active,
  config,
}: {
  readonly active: boolean;
  readonly config: GuidedAppConfig;
}) {
  const expandVal = useSharedValue(0);
  const flashVal = useSharedValue(0);

  useEffect(() => {
    if (!active) {
      expandVal.value = 0;
      flashVal.value = 0;
      return;
    }

    expandVal.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 150 }),
        withDelay(
          350,
          withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) })
        ),
        withDelay(1900, withTiming(0, { duration: 350 }))
      ),
      -1,
      false
    );

    flashVal.value = withRepeat(
      withSequence(
        withDelay(
          1350,
          withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) })
        ),
        withTiming(0, { duration: 380, easing: Easing.out(Easing.quad) }),
        withDelay(1380, withTiming(0, { duration: 0 }))
      ),
      -1,
      false
    );
  }, [active, expandVal, flashVal]);

  const trackingRowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expandVal.value, [0, 0.4, 1], [0, 0.8, 1]),
    transform: [
      { translateY: interpolate(expandVal.value, [0, 1], [-8, 0]) },
      { scaleY: interpolate(expandVal.value, [0, 1], [0.7, 1]) },
    ],
  }));

  const flashOverlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(flashVal.value, [0, 1], [0, 0.72]),
  }));

  const frameStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expandVal.value, [0.5, 1], [0.35, 1]),
    transform: [
      { scale: interpolate(flashVal.value, [0, 1], [1, 0.94]) },
    ],
  }));

  return (
    <Animated.View style={[styles.viewfinderWrap, frameStyle]}>
      {/* Viewfinder corner brackets */}
      <View style={[styles.corner, styles.cornerTL]} />
      <View style={[styles.corner, styles.cornerTR]} />
      <View style={[styles.corner, styles.cornerBL]} />
      <View style={[styles.corner, styles.cornerBR]} />

      <View style={styles.phoneShellCompact}>
        <View
          style={[styles.phoneHeader, { backgroundColor: config.accentColor }]}
        >
          <View style={styles.phoneHeaderDot} />
          <Text style={styles.phoneHeaderLabel}>{config.label}</Text>
        </View>

        <View style={styles.phoneBody}>
          <View style={styles.orderRow}>
            <View style={styles.orderThumb} />
            <View style={styles.orderLines}>
              <View style={styles.skeletonBarWide} />
              <View style={styles.skeletonBarShort} />
            </View>
          </View>

          <Animated.View style={[styles.trackingBox, trackingRowStyle]}>
            <Text style={styles.trackingLabel}>TRACKING #</Text>
            <Text style={styles.trackingCode}>{config.sampleTracking}</Text>
          </Animated.View>
        </View>

        <Animated.View
          pointerEvents="none"
          style={[styles.shutterFlash, flashOverlayStyle]}
        />
      </View>
    </Animated.View>
  );
}

export function ReceiptGuideScene({
  active,
  config,
}: {
  readonly active: boolean;
  readonly config: GuidedAppConfig;
}) {
  return (
    <View style={styles.sceneCanvas}>
      {config.id === 'tiktok' ? (
        <ScreenshotWalkthrough
          active={active}
          frames={TIKTOK_RECEIPT_FRAMES}
        />
      ) : config.id === 'shopee' ? (
        <ScreenshotWalkthrough
          active={active}
          frames={SHOPEE_RECEIPT_FRAMES}
        />
      ) : config.id === 'lazada' ? (
        <ScreenshotWalkthrough
          active={active}
          frames={LAZADA_RECEIPT_FRAMES}
        />
      ) : (
        <FallbackReceiptMockup active={active} config={config} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  appPillsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  appPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: 'transparent',
  },
  appPillOnBrand: {
    borderColor: 'rgba(255, 255, 255, 0.32)',
  },
  appPillOnBrandActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  appPillText: {
    fontFamily: 'GoogleSans-Medium',
    fontSize: 12.5,
    color: '#64748B',
  },
  appPillTextOnBrand: {
    color: 'rgba(255, 255, 255, 0.86)',
  },
  heroPulseRing: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.65)',
  },
  heroLogoCard: {
    width: 148,
    height: 148,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 10,
  },
  heroLogoImage: {
    width: '100%',
    height: 54,
  },
  sceneCanvas: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneShell: {
    width: 176,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#1E293B',
    overflow: 'hidden',
  },
  phoneShellCompact: {
    width: 172,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 3,
    borderColor: '#1E293B',
    overflow: 'hidden',
  },
  phoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  phoneHeaderDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  phoneHeaderLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11,
    color: '#FFFFFF',
  },
  phoneBody: {
    padding: 12,
    gap: 8,
  },
  slotCaption: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 8.5,
    letterSpacing: 0.9,
    color: '#94A3B8',
  },
  addressSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    padding: 8,
    borderWidth: 1.5,
    borderColor: '#93C5FD',
  },
  slotPin: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotLines: {
    flex: 1,
  },
  slotTitle: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 10,
    color: '#0F172A',
  },
  slotSub: {
    fontFamily: 'GoogleSans-Regular',
    fontSize: 8.5,
    color: '#64748B',
  },
  slotCheck: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonBarWide: {
    height: 7,
    width: '82%',
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  skeletonBarShort: {
    height: 7,
    width: '54%',
    borderRadius: 4,
    backgroundColor: '#F1F5F9',
  },
  copyActionWrap: {
    marginTop: 18,
  },
  copyActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(33, 92, 212, 0.09)',
  },
  copyActionPillCopied: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  copyActionText: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 13,
    color: '#215cd4',
  },
  copyActionTextCopied: {
    color: '#059669',
  },
  viewfinderWrap: {
    padding: 12,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderColor: '#215cd4',
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 6,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderThumb: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#FDE68A',
  },
  orderLines: {
    flex: 1,
    gap: 5,
  },
  trackingBox: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: '#215cd4',
  },
  trackingLabel: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 8,
    letterSpacing: 0.9,
    color: '#215cd4',
  },
  trackingCode: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11.5,
    color: '#0F172A',
    marginTop: 2,
  },
  shutterFlash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FFFFFF',
  },
  pressedSoft: {
    opacity: 0.72,
  },
});
