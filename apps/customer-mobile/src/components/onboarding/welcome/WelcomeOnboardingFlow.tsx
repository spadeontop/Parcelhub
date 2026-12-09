import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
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
  interpolateColor,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { WELCOME_SLIDES } from './slides';
import { SceneStage } from './scenes/SceneStage';
import { WelcomeHeroScene } from './scenes/WelcomeHeroScene';
import { OrderScene } from './scenes/OrderScene';
import { PaymentScene } from './scenes/PaymentScene';
import { HubReceiveScene } from './scenes/HubReceiveScene';
import { NotifyClaimScene } from './scenes/NotifyClaimScene';
import { ShopAppPickerSlide } from './ShopAppPickerSlide';
import { PaginationDots } from './PaginationDots';
import { extractGuidedShopApps } from './AppSetupParts';
import { SetupCarousel, type SetupCarouselHandle } from './SetupCarousel';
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

export interface WelcomeOnboardingFlowHandle {
  handleBack: () => void;
}

export const WelcomeOnboardingFlow = forwardRef<
  WelcomeOnboardingFlowHandle,
  WelcomeOnboardingFlowProps
>(function WelcomeOnboardingFlow(
  { initialShopApp, initialShopApps, onComplete, onSkip },
  ref
) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useAnimatedRef<Animated.FlatList<WelcomeSlide>>();
  const setupRef = useRef<SetupCarouselHandle>(null);

  const [phase, setPhase] = useState<'welcome' | 'setup'>('welcome');
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedShopApps, setSelectedShopApps] = useState<ShopAppId[]>(() => {
    if (initialShopApps && initialShopApps.length > 0) {
      return [...initialShopApps];
    }
    return initialShopApp ? [initialShopApp] : [];
  });

  const guidedShopApps = useMemo(
    () => extractGuidedShopApps(selectedShopApps),
    [selectedShopApps]
  );

  const scrollX = useSharedValue(0);
  const pendingIndexTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingIndexTimer = useCallback(() => {
    if (pendingIndexTimerRef.current) {
      clearTimeout(pendingIndexTimerRef.current);
      pendingIndexTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingIndexTimer, [clearPendingIndexTimer]);

  const isLastSlide = activeIndex === WELCOME_SLIDES.length - 1;
  const activeSlide = WELCOME_SLIDES[activeIndex];
  const isBrandTheme =
    activeSlide.kind === 'story' && activeSlide.theme === 'brand';

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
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

  const goToIndex = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(WELCOME_SLIDES.length - 1, nextIndex));
      clearPendingIndexTimer();
      if (width <= 0) {
        setActiveIndex(clamped);
        return;
      }

      listRef.current?.scrollToOffset({
        offset: clamped * width,
        animated: true,
      });

      pendingIndexTimerRef.current = setTimeout(() => {
        pendingIndexTimerRef.current = null;
        setActiveIndex(clamped);
      }, 380);
    },
    [clearPendingIndexTimer, listRef, width]
  );

  const handleMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      clearPendingIndexTimer();
      if (width <= 0) return;
      const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
      if (nextIndex >= 0 && nextIndex < WELCOME_SLIDES.length) {
        setActiveIndex(nextIndex);
      }
    },
    [clearPendingIndexTimer, width]
  );

  const handleFinishOnboarding = () => {
    if (selectedShopApps.length > 0) {
      onComplete({
        preferredShopApp: selectedShopApps[0],
        preferredShopApps: selectedShopApps,
      });
    } else {
      onSkip();
    }
  };

  const handlePrimaryAction = () => {
    if (isLastSlide) {
      if (guidedShopApps.length > 0) {
        setPhase('setup');
        return;
      }
      handleFinishOnboarding();
      return;
    }
    goToIndex(activeIndex + 1);
  };

  const handleToggleShopApp = (app: ShopAppId) => {
    setSelectedShopApps((prev) =>
      prev.includes(app) ? prev.filter((item) => item !== app) : [...prev, app]
    );
  };

  useImperativeHandle(ref, () => ({
    handleBack: () => {
      if (phase === 'setup' && setupRef.current) {
        setupRef.current.handleBack();
        return;
      }
      if (activeIndex > 0) {
        goToIndex(activeIndex - 1);
        return;
      }
      onSkip();
    },
  }));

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
        onScrollBeginDrag={clearPendingIndexTimer}
        onMomentumScrollEnd={handleMomentumEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item, index }) => {
          const isSlideActive = index === activeIndex;
          const isItemBrand = item.kind === 'story' && item.theme === 'brand';
          const isTappableToAdvance =
            item.kind === 'story' && index < WELCOME_SLIDES.length - 1;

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
            brandFirstSlide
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

      {phase === 'setup' && guidedShopApps.length > 0 ? (
        <SetupCarousel
          ref={setupRef}
          guidedApps={guidedShopApps}
          onBack={() => setPhase('welcome')}
          onDone={handleFinishOnboarding}
        />
      ) : null}
    </Animated.View>
  );
});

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
  receiptGuideWrap: {
    width: '100%',
    maxWidth: 320,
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
