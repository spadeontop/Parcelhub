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
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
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

const AnimatedPath = Animated.createAnimatedComponent(Path);

const DOT_SIZE = 8;
const DOT_RADIUS = DOT_SIZE / 2;
const DOT_ACTIVE_WIDTH = 24;
const DOT_GAP = 8;
const DOT_STEP = DOT_SIZE + DOT_GAP;
const DOT_EXTRA = DOT_ACTIVE_WIDTH - DOT_SIZE;

function PaginationTrackDot({
  index,
  scrollX,
  pageWidth,
  onPress,
}: {
  index: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
  onPress: () => void;
}) {
  const dotStyle = useAnimatedStyle(() => {
    const safeWidth = pageWidth > 0 ? pageWidth : 1;
    const page = scrollX.value / safeWidth;
    // Stay parked to the right while the worm reaches out,
    // then glide into its left-hand resting slot while hidden under the worm.
    const shiftProgress = Math.max(0, Math.min(1, (page - (index - 0.5)) / 0.5));
    const translateX = index * DOT_STEP + (1 - shiftProgress) * DOT_EXTRA;

    // Fade completely out while the droplet is covering this dot so zero grey peeks out
    const dist = Math.abs(page - index);
    const opacity = dist < 0.45 ? 0 : Math.min(1, (dist - 0.45) / 0.25);

    return {
      opacity,
      transform: [{ translateX }],
      backgroundColor: interpolateColor(
        scrollX.value,
        [0, safeWidth],
        ['rgba(255, 255, 255, 0.35)', '#CBD5E1']
      ),
    };
  });

  return (
    <Animated.View style={[styles.trackDotWrap, dotStyle]}>
      <Pressable onPress={onPress} hitSlop={8} style={styles.trackDotHit} />
    </Animated.View>
  );
}

function PaginationDots({
  count,
  scrollX,
  pageWidth,
  onPressDot,
}: {
  count: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
  onPressDot: (index: number) => void;
}) {
  const totalWidth = DOT_ACTIVE_WIDTH + Math.max(0, count - 1) * DOT_STEP;

  const wormProps = useAnimatedProps(() => {
    const safeWidth = pageWidth > 0 ? pageWidth : 1;
    const maxPage = Math.max(0, count - 1);
    const rawPage = scrollX.value / safeWidth;
    const page = Math.max(0, Math.min(maxPage, rawPage));
    const idx = Math.floor(page);
    const frac = page - idx;

    // Leading edge stretches early to engulf the next dot;
    // trailing edge follows smoothly like a water droplet, settling back to 24px wide.
    const headRaw = Math.min(1, frac / 0.6);
    const headT = 1 - (1 - headRaw) * (1 - headRaw);

    const tailRaw = Math.max(0, (frac - 0.35) / 0.65);
    const tailT = tailRaw * tailRaw * (3 - 2 * tailRaw);

    const left = (idx + tailT) * DOT_STEP;
    const right = (idx + headT) * DOT_STEP + DOT_ACTIVE_WIDTH;

    // Quadratic Bezier (parabolic) hourglass waist in the middle while both ends stay full 8px circles
    const stretchBell = 4 * frac * (1 - frac);
    const pinch = 3.2 * stretchBell;
    const lx = left + DOT_RADIUS;
    const rx = right - DOT_RADIUS;
    const mx = (lx + rx) / 2;

    const d = `M ${lx} 0 Q ${mx} ${pinch} ${rx} 0 A ${DOT_RADIUS} ${DOT_RADIUS} 0 0 1 ${rx} ${DOT_SIZE} Q ${mx} ${DOT_SIZE - pinch} ${lx} ${DOT_SIZE} A ${DOT_RADIUS} ${DOT_RADIUS} 0 0 1 ${lx} 0 Z`;

    return {
      d,
      fill: interpolateColor(
        scrollX.value,
        [0, safeWidth],
        ['#FFFFFF', '#215cd4']
      ),
    };
  });

  return (
    <View style={[styles.dotsRow, { width: totalWidth, height: DOT_SIZE }]}>
      {Array.from({ length: count }).map((_, idx) => (
        <PaginationTrackDot
          key={idx}
          index={idx}
          scrollX={scrollX}
          pageWidth={pageWidth}
          onPress={() => onPressDot(idx)}
        />
      ))}
      <Svg
        pointerEvents="none"
        width={totalWidth}
        height={DOT_SIZE}
        style={styles.dotDropletSvg}
      >
        <AnimatedPath animatedProps={wormProps} />
      </Svg>
    </View>
  );
}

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
  initialShopApp,
  onComplete,
  onSkip,
}: WelcomeOnboardingFlowProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useAnimatedRef<Animated.FlatList<WelcomeSlide>>();

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedShopApps, setSelectedShopApps] = useState<ShopAppId[]>(
    initialShopApp ? [initialShopApp] : []
  );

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
      if (selectedShopApps.length > 0) {
        onComplete({
          preferredShopApp: selectedShopApps[0],
          preferredShopApps: selectedShopApps,
        });
      } else {
        onSkip();
      }
      return;
    }
    goToIndex(activeIndex + 1);
  };

  const handleToggleShopApp = (app: ShopAppId) => {
    setSelectedShopApps((prev) =>
      prev.includes(app) ? prev.filter((item) => item !== app) : [...prev, app]
    );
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
            accessibilityLabel="Back"
            style={styles.backBtn}
          >
            <ChevronLeft
              size={24}
              strokeWidth={2.4}
              color={isBrandTheme ? '#FFFFFF' : '#334155'}
            />
          </Pressable>
        ) : (
          <View />
        )}

        {!isLastSlide ? (
          <Pressable onPress={onSkip} hitSlop={10} style={styles.skipBtn}>
            <Animated.Text style={[styles.skipText, skipTextAnimatedStyle]}>
              Skip
            </Animated.Text>
          </Pressable>
        ) : (
          <View />
        )}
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
          if (item.kind === 'shop_picker') {
            return (
              <View style={[styles.pickerPage, { width }]}>
                <View style={styles.pickerHeader}>
                  {item.eyebrow ? (
                    <Text style={[styles.eyebrow, { color: item.accentColor }]}>
                      {item.eyebrow}
                    </Text>
                  ) : null}
                  <Text style={styles.pickerTitle}>{item.title}</Text>
                  <Text style={styles.pickerDescription}>
                    {item.description}
                  </Text>
                </View>

                <ShopAppPickerSlide
                  selectedApps={selectedShopApps}
                  onToggleApp={handleToggleShopApp}
                />
              </View>
            );
          }

          return (
            <Pressable
              disabled={!isTappableToAdvance}
              onPress={() => goToIndex(index + 1)}
              style={[styles.slidePage, { width }]}
            >
              <View style={styles.visualArea}>
                <SceneStage
                  backgroundColor={item.stageBg}
                  accentColor={item.accentColor}
                  active={isSlideActive}
                >
                  {renderScene(item.scene, isSlideActive)}
                </SceneStage>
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
        <View style={styles.footerRow}>
          <PaginationDots
            count={WELCOME_SLIDES.length}
            scrollX={scrollX}
            pageWidth={width}
            onPressDot={goToIndex}
          />

          <Pressable onPress={handlePrimaryAction} hitSlop={8}>
            {({ pressed }) =>
              isLastSlide && selectedShopApps.length === 0 ? (
                <View
                  style={[
                    styles.skipPillBtn,
                    pressed && styles.primaryBtnPressed,
                  ]}
                >
                  <Text style={styles.skipPillText}>Skip</Text>
                </View>
              ) : (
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
              )
            }
          </Pressable>
        </View>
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
  pickerPage: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'center',
    gap: 28,
  },
  pickerHeader: {
    alignItems: 'center',
  },
  pickerTitle: {
    fontFamily: 'GoogleSans-Bold',
    fontSize: 28,
    lineHeight: 34,
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  pickerDescription: {
    fontFamily: 'GoogleSans-Regular',
    fontSize: 15,
    lineHeight: 22,
    color: '#475569',
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 300,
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
  dotsCenterWrap: {
    alignItems: 'center',
  },
  dotsRow: {
    position: 'relative',
  },
  trackDotWrap: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  trackDotHit: {
    width: DOT_SIZE,
    height: DOT_SIZE,
  },
  dotDropletSvg: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  nextCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipPillBtn: {
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipPillText: {
    fontSize: 15,
    fontFamily: 'GoogleSans-Bold',
    color: '#215cd4',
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
