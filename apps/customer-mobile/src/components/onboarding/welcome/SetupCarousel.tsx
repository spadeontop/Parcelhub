import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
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
  Easing,
  FadeInRight,
  FadeOutRight,
  interpolateColor,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { SceneStage } from './scenes/SceneStage';
import { PaginationDots } from './PaginationDots';
import {
  AppSwitcherPills,
  CopyHubAddressAction,
  GUIDED_APP_CONFIG,
  HubAddressScene,
  ReceiptGuideScene,
  SetupHeroScene,
  type GuidedShopAppId,
} from './AppSetupParts';

interface SetupSlideItem {
  readonly id: 'setup_intro' | 'setup_address' | 'setup_receipt';
  readonly theme: 'brand' | 'light';
  readonly accentColor: string;
  readonly stageBg: string;
}

const SETUP_SLIDES: readonly SetupSlideItem[] = [
  {
    id: 'setup_intro',
    theme: 'brand',
    accentColor: '#215cd4',
    stageBg: 'transparent',
  },
  {
    id: 'setup_address',
    theme: 'light',
    accentColor: '#215cd4',
    stageBg: '#EFF6FF',
  },
  {
    id: 'setup_receipt',
    theme: 'light',
    accentColor: '#215cd4',
    stageBg: '#EFF6FF',
  },
];

export interface SetupCarouselHandle {
  handleBack: () => void;
}

export const SetupCarousel = forwardRef<
  SetupCarouselHandle,
  {
    readonly guidedApps: readonly GuidedShopAppId[];
    readonly onBack: () => void;
    readonly onDone: () => void;
  }
>(function SetupCarousel({ guidedApps, onBack, onDone }, ref) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useAnimatedRef<Animated.FlatList<SetupSlideItem>>();

  const [activeIndex, setActiveIndex] = useState(0);
  const [activeApp, setActiveApp] = useState<GuidedShopAppId>(
    guidedApps[0] ?? 'shopee'
  );

  useEffect(() => {
    if (guidedApps.length > 0 && !guidedApps.includes(activeApp)) {
      setActiveApp(guidedApps[0]);
    }
  }, [activeApp, guidedApps]);

  const scrollX = useSharedValue(0);
  const pendingIndexTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingIndexTimer = useCallback(() => {
    if (pendingIndexTimerRef.current) {
      clearTimeout(pendingIndexTimerRef.current);
      pendingIndexTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearPendingIndexTimer, [clearPendingIndexTimer]);

  const isLastSlide = activeIndex === SETUP_SLIDES.length - 1;
  const isBrandTheme = SETUP_SLIDES[activeIndex]?.theme === 'brand';
  const setupConfig = GUIDED_APP_CONFIG[activeApp];
  const brandColor = setupConfig.accentColor;

  const containerAnimatedStyle = useAnimatedStyle(() => {
    const safeWidth = width > 0 ? width : 1;
    return {
      backgroundColor: interpolateColor(
        scrollX.value,
        [0, safeWidth],
        [brandColor, '#F8FAFC']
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

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const goToIndex = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(SETUP_SLIDES.length - 1, nextIndex));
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
      if (nextIndex >= 0 && nextIndex < SETUP_SLIDES.length) {
        setActiveIndex(nextIndex);
      }
    },
    [clearPendingIndexTimer, width]
  );

  const handleBackPress = () => {
    if (activeIndex > 0) {
      goToIndex(activeIndex - 1);
      return;
    }
    onBack();
  };

  useImperativeHandle(ref, () => ({
    handleBack: handleBackPress,
  }));

  const handlePrimaryAction = () => {
    if (isLastSlide) {
      onDone();
      return;
    }
    goToIndex(activeIndex + 1);
  };

  return (
    <Animated.View
      entering={FadeInRight.duration(300).easing(Easing.out(Easing.cubic))}
      exiting={FadeOutRight.duration(260).easing(Easing.in(Easing.cubic))}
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
        <Pressable
          onPress={handleBackPress}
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

        <Pressable onPress={onDone} hitSlop={10} style={styles.skipBtn}>
          <Animated.Text style={[styles.skipText, skipTextAnimatedStyle]}>
            Skip
          </Animated.Text>
        </Pressable>
      </View>

      <Animated.FlatList
        ref={listRef}
        data={SETUP_SLIDES}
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
          const isIntro = item.id === 'setup_intro';
          const isAddress = item.id === 'setup_address';
          const isItemBrand = item.theme === 'brand';
          const canTapAdvance = index < SETUP_SLIDES.length - 1;

          return (
            <Pressable
              disabled={!canTapAdvance}
              onPress={() => goToIndex(index + 1)}
              style={[styles.slidePage, { width }]}
            >
              <AppSwitcherPills
                guidedApps={guidedApps}
                activeApp={activeApp}
                onBrand={isItemBrand}
                onSelectApp={setActiveApp}
              />

              <View style={styles.visualArea}>
                <SceneStage
                  backgroundColor={item.stageBg}
                  accentColor={isItemBrand ? brandColor : item.accentColor}
                  active={isSlideActive}
                >
                  {isIntro ? (
                    <SetupHeroScene
                      active={isSlideActive}
                      config={setupConfig}
                    />
                  ) : isAddress ? (
                    <HubAddressScene
                      active={isSlideActive}
                      config={setupConfig}
                    />
                  ) : (
                    <ReceiptGuideScene
                      active={isSlideActive}
                      config={setupConfig}
                    />
                  )}
                </SceneStage>
              </View>

              <View style={styles.slideHeader}>
                <Text
                  style={[
                    styles.eyebrow,
                    {
                      color: isItemBrand
                        ? 'rgba(255, 255, 255, 0.72)'
                        : item.accentColor,
                    },
                  ]}
                >
                  {isIntro
                    ? 'QUICK SETUP'
                    : isAddress
                      ? `01 · ${setupConfig.label.toUpperCase()}`
                      : `02 · ${setupConfig.label.toUpperCase()}`}
                </Text>
                <Text style={[styles.title, isItemBrand && styles.textOnBrand]}>
                  {isIntro
                    ? `Setting up ${setupConfig.label}`
                    : isAddress
                      ? 'Use our hub address'
                      : 'Screenshot your order'}
                </Text>
                <Text
                  style={[
                    styles.description,
                    isItemBrand && styles.descriptionOnBrand,
                  ]}
                >
                  {isIntro
                    ? setupConfig.introDescription
                    : isAddress
                      ? setupConfig.addressTip
                      : setupConfig.receiptTip}
                </Text>
                {isAddress ? <CopyHubAddressAction /> : null}
              </View>
            </Pressable>
          );
        }}
      />

      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <PaginationDots
            count={SETUP_SLIDES.length}
            scrollX={scrollX}
            pageWidth={width}
            brandFirstSlide
            onPressDot={goToIndex}
          />

          <Pressable onPress={handlePrimaryAction} hitSlop={8}>
            {({ pressed }) => (
              <Animated.View
                style={[
                  styles.nextCircleBtn,
                  primaryBtnAnimatedStyle,
                  pressed && styles.primaryBtnPressed,
                ]}
              >
                {isLastSlide ? (
                  <Check size={24} color="#FFFFFF" strokeWidth={2.8} />
                ) : (
                  <ChevronRight
                    size={24}
                    color={isBrandTheme ? brandColor : '#FFFFFF'}
                    strokeWidth={2.6}
                  />
                )}
              </Animated.View>
            )}
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 6,
    paddingRight: 8,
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
  visualArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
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
  textOnBrand: {
    color: '#FFFFFF',
  },
  descriptionOnBrand: {
    color: 'rgba(255, 255, 255, 0.86)',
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
  nextCircleBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#215cd4',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#215cd4',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 6,
  },
  primaryBtnPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.96 }],
  },
});
