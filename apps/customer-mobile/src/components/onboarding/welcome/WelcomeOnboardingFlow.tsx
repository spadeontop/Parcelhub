import React, { useState } from 'react';
import {
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolateColor,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { WELCOME_SLIDES } from './slides';
import { SceneStage } from './scenes/SceneStage';
import { WelcomeHeroScene } from './scenes/WelcomeHeroScene';
import { OrderScene } from './scenes/OrderScene';
import { PaymentScene } from './scenes/PaymentScene';
import { HubReceiveScene } from './scenes/HubReceiveScene';
import { NotifyClaimScene } from './scenes/NotifyClaimScene';
import { ShopAppPickerSlide } from './ShopAppPickerSlide';
import type {
  ShopAppId,
  WelcomeOnboardingFlowProps,
  WelcomeSceneId,
  WelcomeSlide,
} from './types';

function renderScene(scene: WelcomeSceneId, active: boolean) {
  switch (scene) {
    case 'welcome':
      return <WelcomeHeroScene active={active} />;
    case 'order':
      return <OrderScene active={active} />;
    case 'payment':
      return <PaymentScene active={active} />;
    case 'hub_receive':
      return <HubReceiveScene active={active} />;
    case 'notify_claim':
      return <NotifyClaimScene active={active} />;
  }
}

export function WelcomeOnboardingFlow({
  initialShopApp = 'shopee',
  onComplete,
  onSkip,
}: WelcomeOnboardingFlowProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useAnimatedRef<Animated.FlatList<WelcomeSlide>>();

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedShopApp, setSelectedShopApp] = useState<ShopAppId>(initialShopApp);

  const scrollX = useSharedValue(0);
  const animScrollX = useSharedValue(0);
  const isAnimatingScroll = useSharedValue(false);

  const isLastSlide = activeIndex === WELCOME_SLIDES.length - 1;
  const activeSlide = WELCOME_SLIDES[activeIndex];
  const isBrandTheme =
    activeSlide.kind === 'story' && activeSlide.theme === 'brand';
  const primaryLabel = isLastSlide
    ? 'Get Started'
    : activeSlide.kind === 'story' && activeSlide.ctaLabel
      ? activeSlide.ctaLabel
      : 'Next';

  useAnimatedReaction(
    () => animScrollX.value,
    (x) => {
      if (isAnimatingScroll.value) {
        scrollTo(listRef, x, 0, false);
      }
    }
  );

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
    onBeginDrag: () => {
      isAnimatingScroll.value = false;
      cancelAnimation(animScrollX);
    },
  });

  const containerAnimatedStyle = useAnimatedStyle(() => {
    const safeWidth = width > 0 ? width : 1;
    return {
      backgroundColor: interpolateColor(
        scrollX.value,
        [0, safeWidth],
        ['#215cd4', '#F8FAFC']
      ),
    };
  });

  const primaryBtnAnimatedStyle = useAnimatedStyle(() => {
    const safeWidth = width > 0 ? width : 1;
    return {
      backgroundColor: interpolateColor(
        scrollX.value,
        [0, safeWidth],
        ['#FFFFFF', '#215cd4']
      ),
    };
  });

  const primaryBtnTextAnimatedStyle = useAnimatedStyle(() => {
    const safeWidth = width > 0 ? width : 1;
    return {
      color: interpolateColor(
        scrollX.value,
        [0, safeWidth],
        ['#215cd4', '#FFFFFF']
      ),
    };
  });

  const skipTextAnimatedStyle = useAnimatedStyle(() => {
    const safeWidth = width > 0 ? width : 1;
    return {
      color: interpolateColor(
        scrollX.value,
        [0, safeWidth],
        ['rgba(255, 255, 255, 0.85)', '#64748B']
      ),
    };
  });

  const goToIndex = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(WELCOME_SLIDES.length - 1, nextIndex));
    setActiveIndex(clamped);
    if (width <= 0) return;

    animScrollX.value = scrollX.value;
    isAnimatingScroll.value = true;
    animScrollX.value = withTiming(
      clamped * width,
      { duration: 540, easing: Easing.inOut(Easing.cubic) },
      () => {
        isAnimatingScroll.value = false;
      }
    );
  };

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    if (nextIndex >= 0 && nextIndex < WELCOME_SLIDES.length) {
      setActiveIndex(nextIndex);
    }
  };

  const handlePrimaryAction = () => {
    if (isLastSlide) {
      onComplete({ preferredShopApp: selectedShopApp });
      return;
    }
    goToIndex(activeIndex + 1);
  };

  return (
    <Animated.View
      style={[
        styles.container,
        containerAnimatedStyle,
        {
          paddingTop: Math.max(insets.top, 12),
          paddingBottom: Math.max(insets.bottom, 20),
        },
      ]}
    >
      <StatusBar barStyle={isBrandTheme ? 'light-content' : 'dark-content'} />

      <View style={styles.topBar}>
        {activeIndex > 0 ? (
          <Pressable
            onPress={() => goToIndex(activeIndex - 1)}
            hitSlop={10}
            style={styles.backBtn}
          >
            <ChevronLeft size={20} color={isBrandTheme ? '#FFFFFF' : '#334155'} />
            <Text style={[styles.backText, isBrandTheme && styles.textOnBrand]}>
              Back
            </Text>
          </Pressable>
        ) : (
          <View />
        )}

        <Pressable onPress={onSkip} hitSlop={10} style={styles.skipBtn}>
          <Animated.Text style={[styles.skipText, skipTextAnimatedStyle]}>
            Skip
          </Animated.Text>
        </Pressable>
      </View>

      <Animated.FlatList
        ref={listRef}
        data={WELCOME_SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={handleMomentumEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item, index }) => {
          const isSlideActive = index === activeIndex;
          const isItemBrand = item.kind === 'story' && item.theme === 'brand';
          const isTappableToAdvance = item.kind === 'story' && index < WELCOME_SLIDES.length - 1;
          return (
            <Pressable
              disabled={!isTappableToAdvance}
              onPress={() => goToIndex(index + 1)}
              style={[styles.slidePage, { width }]}
            >
              <View style={styles.visualArea}>
                {item.kind === 'story' ? (
                  <SceneStage
                    backgroundColor={item.stageBg}
                    accentColor={item.accentColor}
                    active={isSlideActive}
                  >
                    {renderScene(item.scene, isSlideActive)}
                  </SceneStage>
                ) : (
                  <ShopAppPickerSlide
                    selectedApp={selectedShopApp}
                    onSelectApp={setSelectedShopApp}
                  />
                )}
              </View>

              <View style={styles.slideHeader}>
                {item.eyebrow ? (
                  <Text
                    style={[
                      styles.eyebrow,
                      { color: isItemBrand ? 'rgba(255, 255, 255, 0.72)' : item.accentColor },
                    ]}
                  >
                    {item.eyebrow}
                  </Text>
                ) : null}
                <Text style={[styles.title, isItemBrand && styles.textOnBrand]}>
                  {item.title}
                </Text>
                <Text
                  style={[
                    styles.description,
                    isItemBrand && styles.descriptionOnBrand,
                  ]}
                >
                  {item.description}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />

      <View style={styles.footer}>
        {isLastSlide ? (
          <View style={styles.footerLast}>
            <View style={styles.dotsRow}>
              {WELCOME_SLIDES.map((slide, idx) => {
                const isCurrent = idx === activeIndex;
                return (
                  <Pressable
                    key={slide.id}
                    onPress={() => goToIndex(idx)}
                    hitSlop={8}
                    style={[
                      styles.dot,
                      isCurrent && [
                        styles.dotActive,
                        { backgroundColor: activeSlide.accentColor },
                      ],
                    ]}
                  />
                );
              })}
            </View>

            <Pressable onPress={handlePrimaryAction}>
              {({ pressed }) => (
                <Animated.View
                  style={[
                    styles.primaryBtn,
                    primaryBtnAnimatedStyle,
                    pressed && styles.primaryBtnPressed,
                  ]}
                >
                  <Animated.Text
                    style={[styles.primaryBtnText, primaryBtnTextAnimatedStyle]}
                  >
                    {primaryLabel}
                  </Animated.Text>
                  <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
                </Animated.View>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={styles.footerRow}>
            <View style={styles.dotsRow}>
              {WELCOME_SLIDES.map((slide, idx) => {
                const isCurrent = idx === activeIndex;
                return (
                  <Pressable
                    key={slide.id}
                    onPress={() => goToIndex(idx)}
                    hitSlop={8}
                    style={[
                      styles.dot,
                      isBrandTheme && styles.dotOnBrand,
                      isCurrent && [
                        styles.dotActive,
                        {
                          backgroundColor: isBrandTheme
                            ? '#FFFFFF'
                            : activeSlide.accentColor,
                        },
                      ],
                    ]}
                  />
                );
              })}
            </View>

            <Pressable onPress={handlePrimaryAction} hitSlop={8}>
              {({ pressed }) => (
                <Animated.View
                  style={[
                    styles.nextCircleBtn,
                    primaryBtnAnimatedStyle,
                    pressed && styles.primaryBtnPressed,
                  ]}
                >
                  <ChevronRight
                    size={24}
                    color={isBrandTheme ? activeSlide.accentColor : '#FFFFFF'}
                    strokeWidth={2.6}
                  />
                </Animated.View>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  containerBrand: {
    backgroundColor: '#215cd4',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  brandPill: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  brandPillOnBrand: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  textOnBrand: {
    color: '#FFFFFF',
  },
  skipTextOnBrand: {
    color: 'rgba(255, 255, 255, 0.85)',
  },
  descriptionOnBrand: {
    color: 'rgba(255, 255, 255, 0.86)',
  },
  dotOnBrand: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  brandText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.3,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 6,
    paddingRight: 8,
  },
  backText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  skipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  slidePage: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'center',
    gap: 28,
  },
  slideHeader: {
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  eyebrow: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 11,
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  title: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 28,
    lineHeight: 34,
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  description: {
    fontFamily: 'GoogleSans-Regular',
    fontSize: 15,
    lineHeight: 22,
    color: '#475569',
    textAlign: 'center',
    marginTop: 12,
    maxWidth: 300,
  },
  visualArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: 28,
    paddingTop: 8,
    paddingBottom: 12,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
  },
  footerLast: {
    gap: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nextCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
  },
  dotActive: {
    width: 24,
  },
  primaryBtn: {
    height: 54,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  primaryBtnText: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 16,
    color: '#FFFFFF',
  },
});
