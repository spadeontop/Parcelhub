import React, { useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, ChevronLeft } from 'lucide-react-native';
import { WELCOME_SLIDES } from './slides';
import { SceneStage } from './scenes/SceneStage';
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
  const listRef = useRef<FlatList<WelcomeSlide>>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedShopApp, setSelectedShopApp] = useState<ShopAppId>(initialShopApp);

  const isLastSlide = activeIndex === WELCOME_SLIDES.length - 1;
  const activeSlide = WELCOME_SLIDES[activeIndex];

  const goToIndex = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(WELCOME_SLIDES.length - 1, nextIndex));
    setActiveIndex(clamped);
    listRef.current?.scrollToIndex({ index: clamped, animated: true });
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
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 20),
        },
      ]}
    >
      <View style={styles.topBar}>
        {activeIndex > 0 ? (
          <Pressable
            onPress={() => goToIndex(activeIndex - 1)}
            hitSlop={10}
            style={styles.backBtn}
          >
            <ChevronLeft size={20} color="#334155" />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
        ) : (
          <View style={styles.brandPill}>
            <Text style={styles.brandText}>Parcelhub</Text>
          </View>
        )}

        <Pressable onPress={onSkip} hitSlop={10} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={WELCOME_SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onMomentumScrollEnd={handleMomentumEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item, index }) => {
          const isSlideActive = index === activeIndex;
          return (
            <View style={[styles.slidePage, { width }]}>
              <View style={styles.slideHeader}>
                <Text style={[styles.eyebrow, { color: item.accentColor }]}>
                  {item.eyebrow}
                </Text>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.description}>{item.description}</Text>
              </View>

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
            </View>
          );
        }}
      />

      <View style={styles.footer}>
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

        <Pressable
          onPress={handlePrimaryAction}
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: activeSlide.accentColor },
            pressed && styles.primaryBtnPressed,
          ]}
        >
          <Text style={styles.primaryBtnText}>
            {isLastSlide ? 'Get Started' : 'Next'}
          </Text>
          <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
    paddingHorizontal: 24,
    justifyContent: 'center',
    gap: 26,
  },
  slideHeader: {
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: '#475569',
    textAlign: 'center',
    marginTop: 10,
    maxWidth: 320,
  },
  visualArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 18,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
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
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#0F172A',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  primaryBtnPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
