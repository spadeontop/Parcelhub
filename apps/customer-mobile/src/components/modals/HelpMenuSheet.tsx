import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { useSpotlight } from '../../context/SpotlightContext';
import { useAddOrder } from '../../hooks/useAddOrder';
import { HOME_CARD_SHADOW } from '../home/homeStyles';
import {
  closeHelpSheet,
  openHelpSheet,
  useHelpSheetOpen,
} from './helpSheetStore';
import {
  openAppSetupGuide,
  openWelcomeOnboarding,
} from './welcomeModalStore';
import type { GuidedShopAppId } from '../onboarding/welcome';

export { closeHelpSheet, openHelpSheet };

const SHEET_SLIDE_DISTANCE = 520;

interface HelpActionRow {
  id: string;
  title: string;
  subtitle: string;
  isCurrentPage?: boolean;
  icon: React.ReactNode;
  onPress: () => void;
}

const HomeChevronIcon: React.FC = () => (
  <Svg width={5} height={9} viewBox="0 0 6 10" fill="none">
    <Path
      d="M0.75 0.75L4.85 4.85L0.75 8.95"
      stroke="#cbd5e1"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const PlayGuideIcon: React.FC = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke="#2563eb" strokeWidth={1.9} />
    <Path
      d="M10.3 8.8l5.2 3.2-5.2 3.2V8.8z"
      stroke="#2563eb"
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  </Svg>
);

const ReceiptGuideIcon: React.FC = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Rect
      x="5"
      y="3.5"
      width="14"
      height="17"
      rx="2.5"
      stroke="#2563eb"
      strokeWidth={1.9}
    />
    <Path
      d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5"
      stroke="#2563eb"
      strokeWidth={1.85}
      strokeLinecap="round"
    />
  </Svg>
);

const FaqIcon: React.FC = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke="#2563eb" strokeWidth={1.9} />
    <Path
      d="M9.6 9.5a2.5 2.5 0 0 1 4.8.8c0 1.6-2.4 2-2.4 3.4"
      stroke="#2563eb"
      strokeWidth={1.9}
      strokeLinecap="round"
    />
    <Circle cx="12" cy="16.8" r="1" fill="#2563eb" />
  </Svg>
);

const WelcomeGuideIcon: React.FC = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3.5l2.3 5.2 5.2 2.3-5.2 2.3-2.3 5.2-2.3-5.2-5.2-2.3 5.2-2.3L12 3.5z"
      stroke="#2563eb"
      strokeWidth={1.85}
      strokeLinejoin="round"
    />
  </Svg>
);

interface SupportedAppGuideItem {
  readonly id: GuidedShopAppId;
  readonly label: string;
  readonly accentColor: string;
  readonly tintBg: string;
  readonly logo: ImageSourcePropType;
  readonly logoStyle: ImageStyle;
}

const SUPPORTED_APP_GUIDES: readonly SupportedAppGuideItem[] = [
  {
    id: 'shopee',
    label: 'Shopee',
    accentColor: '#EE4D2D',
    tintBg: '#FFF1EE',
    logo: require('../../../assets/images/shop-logos/shopee.png'),
    logoStyle: { width: 66, height: 22 },
  },
  {
    id: 'lazada',
    label: 'Lazada',
    accentColor: '#1E40AF',
    tintBg: '#EFF6FF',
    logo: require('../../../assets/images/shop-logos/lazada.png'),
    logoStyle: { width: 70, height: 20 },
  },
  {
    id: 'tiktok',
    label: 'TikTok Shop',
    accentColor: '#0F172A',
    tintBg: '#F1F5F9',
    logo: require('../../../assets/images/shop-logos/tiktok-shop.png'),
    logoStyle: { width: 78, height: 15 },
  },
];

const HelpCard: React.FC<{
  ribbonLabel?: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}> = ({ ribbonLabel, style, children }) => (
  <View style={[styles.cardShadowShell, style]}>
    <View style={styles.cardClip}>
      {ribbonLabel ? (
        <View pointerEvents="none" style={styles.cornerRibbon}>
          <Text style={styles.cornerRibbonText}>{ribbonLabel}</Text>
        </View>
      ) : null}
      {children}
    </View>
  </View>
);

const HelpActionRowItem: React.FC<{
  row: HelpActionRow;
  hasDivider?: boolean;
  hasRibbonClearance?: boolean;
}> = ({ row, hasDivider = false, hasRibbonClearance = false }) => (
  <TouchableOpacity
    activeOpacity={0.75}
    onPress={row.onPress}
    accessibilityRole="button"
    accessibilityLabel={row.title}
    style={[
      styles.row,
      hasRibbonClearance ? styles.rowWithRibbon : undefined,
      hasDivider ? styles.rowDivider : undefined,
    ]}
  >
    <View style={styles.iconSlot}>{row.icon}</View>
    <View style={styles.rowTextWrap}>
      <Text style={styles.rowTitle} numberOfLines={1}>
        {row.title}
      </Text>
      <Text style={styles.rowSubtitle} numberOfLines={1}>
        {row.subtitle}
      </Text>
    </View>
    <HomeChevronIcon />
  </TouchableOpacity>
);

interface HelpMenuSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExited: () => void;
}

const HelpMenuSheetModal: React.FC<HelpMenuSheetModalProps> = ({
  isOpen,
  onClose,
  onExited,
}) => {
  const { activeScreen, navigateTo } = useNavigationUi();
  const { requestTourReplay } = useSpotlight();
  const { openAddOrder, isBlacklisted } = useAddOrder();
  const insets = useSafeAreaInsets();

  const backdropProgress = useRef(new Animated.Value(0)).current;
  const sheetSlideY = useRef(new Animated.Value(SHEET_SLIDE_DISTANCE)).current;
  const isClosingRef = useRef(false);

  const backdropColor = backdropProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(15, 23, 42, 0)', 'rgba(15, 23, 42, 0.55)'],
  });

  useEffect(() => {
    backdropProgress.stopAnimation();
    sheetSlideY.stopAnimation();

    if (isOpen) {
      isClosingRef.current = false;
      const rafId = requestAnimationFrame(() => {
        Animated.timing(backdropProgress, {
          toValue: 1,
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start();

        Animated.timing(sheetSlideY, {
          toValue: 0,
          duration: 260,
          easing: Easing.bezier(0.2, 0.8, 0.2, 1),
          useNativeDriver: true,
        }).start();
      });
      return () => cancelAnimationFrame(rafId);
    }

    isClosingRef.current = true;
    Animated.timing(backdropProgress, {
      toValue: 0,
      duration: 190,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();

    Animated.timing(sheetSlideY, {
      toValue: SHEET_SLIDE_DISTANCE,
      duration: 210,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && isClosingRef.current) {
        onExited();
      }
    });
  }, [backdropProgress, isOpen, onExited, sheetSlideY]);

  const [displayScreen, setDisplayScreen] = useState(activeScreen);

  useEffect(() => {
    if (isOpen) {
      setDisplayScreen(activeScreen);
    }
  }, [activeScreen, isOpen]);

  const isOnHome = displayScreen === 'home';
  const isOnCreateOrder = displayScreen === 'create_order';

  const handleReplayHomeTour = () => {
    const originScreen = activeScreen;
    onClose();
    requestTourReplay('home', {
      onComplete: !isOnHome ? () => navigateTo(originScreen) : undefined,
    });
    if (!isOnHome) {
      navigateTo('home');
    }
  };

  const handleReplayCreateOrderTour = () => {
    const originScreen = activeScreen;
    onClose();
    if (isBlacklisted) {
      openAddOrder();
      return;
    }
    requestTourReplay('create_order', {
      onComplete: !isOnCreateOrder ? () => navigateTo(originScreen) : undefined,
    });
    if (!isOnCreateOrder) {
      openAddOrder();
    }
  };

  const handleOpenFaq = () => {
    onClose();
    navigateTo('faq');
  };

  const handleOpenWelcomeOnboarding = () => {
    onClose();
    openWelcomeOnboarding(true);
  };

  const handleOpenAppGuide = (app: GuidedShopAppId) => {
    onClose();
    openAppSetupGuide(app);
  };

  const homeTourRow: HelpActionRow = {
    id: 'tour-home',
    title: isOnHome ? 'Replay Home Walkthrough' : 'Home & Tracking Tour',
    subtitle: isOnHome
      ? 'Step-by-step highlight of this screen'
      : 'Dashboard, status buckets & quick actions',
    isCurrentPage: isOnHome,
    icon: <PlayGuideIcon />,
    onPress: handleReplayHomeTour,
  };

  const createOrderTourRow: HelpActionRow = {
    id: 'tour-create-order',
    title: isOnCreateOrder
      ? 'Replay Receipt & Order Guide'
      : 'How to Upload a Receipt',
    subtitle: isOnCreateOrder
      ? 'Step-by-step guide for this screen'
      : 'Shopee, Lazada & TikTok sample guide',
    isCurrentPage: isOnCreateOrder,
    icon: <ReceiptGuideIcon />,
    onPress: handleReplayCreateOrderTour,
  };

  const welcomeOnboardingRow: HelpActionRow = {
    id: 'welcome-onboarding',
    title: 'Welcome & How It Works',
    subtitle: 'Replay the ParcelHub intro & setup flow',
    icon: <WelcomeGuideIcon />,
    onPress: handleOpenWelcomeOnboarding,
  };

  const faqRow: HelpActionRow = {
    id: 'open-faq',
    title: 'Help & FAQs',
    subtitle: 'Ordering, payment, QR passes & claiming',
    icon: <FaqIcon />,
    onPress: handleOpenFaq,
  };

  const guideRows: HelpActionRow[] = isOnCreateOrder
    ? [createOrderTourRow, homeTourRow, welcomeOnboardingRow]
    : isBlacklisted
      ? [homeTourRow, welcomeOnboardingRow]
      : [homeTourRow, createOrderTourRow, welcomeOnboardingRow];
  const hasCurrentPageRibbon = Boolean(guideRows[0]?.isCurrentPage);

  return (
    <Animated.View
      pointerEvents={isOpen ? 'auto' : 'none'}
      style={[styles.backdrop, { backgroundColor: backdropColor }]}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close help menu"
      />

      <Animated.View
        style={[
          styles.sheet,
          {
            paddingBottom: Math.max(insets.bottom, 16) + 10,
            transform: [{ translateY: sheetSlideY }],
          },
        ]}
      >
        <View style={styles.handleBar} />

        <View style={styles.headerBlock}>
          <Text style={styles.title}>Help & Guides</Text>
          <Text style={styles.subtitle}>
            Replay a guided walkthrough or browse answers.
          </Text>
        </View>

        <HelpCard ribbonLabel={hasCurrentPageRibbon ? 'CURRENT' : undefined}>
          {guideRows.map((row, index) => (
            <HelpActionRowItem
              key={row.id}
              row={row}
              hasDivider={index !== 0}
              hasRibbonClearance={index === 0 && hasCurrentPageRibbon}
            />
          ))}
        </HelpCard>

        <HelpCard style={styles.appGuidesCard}>
          <View style={styles.appGuidesHeader}>
            <Text style={styles.appGuidesTitle}>App Setup Guides</Text>
            <Text style={styles.appGuidesSubtitle}>
              Address & receipt steps for your shopping app
            </Text>
          </View>
          <View style={styles.appGuidesRow}>
            {SUPPORTED_APP_GUIDES.map((app) => (
              <TouchableOpacity
                key={app.id}
                activeOpacity={0.78}
                onPress={() => handleOpenAppGuide(app.id)}
                accessibilityRole="button"
                accessibilityLabel={`${app.label} setup guide`}
                style={[
                  styles.appGuideTile,
                  {
                    backgroundColor: app.tintBg,
                    borderColor: `${app.accentColor}26`,
                  },
                ]}
              >
                <Image
                  source={app.logo}
                  style={app.logoStyle}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            ))}
          </View>
        </HelpCard>

        <HelpCard style={styles.faqCard}>
          <HelpActionRowItem row={faqRow} />
        </HelpCard>

        <TouchableOpacity
          activeOpacity={0.78}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={styles.closeButton}
        >
          <Text style={styles.closeLabel}>Close</Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
};

/**
 * Isolated, lazy-mounted Help & Guides bottom sheet gate.
 * Keeps the Modal host stable (`visible={mounted}`) while mounting inner content only when active.
 */
export const HelpMenuSheet: React.FC = () => {
  const isOpen = useHelpSheetOpen();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
    }
  }, [isOpen]);

  const handleExited = useCallback(() => {
    setMounted(false);
  }, []);

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={closeHelpSheet}
    >
      {mounted ? (
        <HelpMenuSheetModal
          isOpen={isOpen}
          onClose={closeHelpSheet}
          onExited={handleExited}
        />
      ) : null}
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 18,
  },
  handleBar: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    marginBottom: 14,
  },
  headerBlock: {
    paddingHorizontal: 4,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontFamily: 'GoogleSans-Bold',
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    fontFamily: 'GoogleSans-Regular',
    color: '#64748b',
    marginTop: 2,
  },
  cardShadowShell: {
    borderRadius: 20,
    backgroundColor: '#ffffff',
    ...HOME_CARD_SHADOW,
  },
  cardClip: {
    position: 'relative',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#edf2f7',
    paddingHorizontal: 16,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  cornerRibbon: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#2563eb',
    borderBottomLeftRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    zIndex: 2,
  },
  cornerRibbonText: {
    fontSize: 9.5,
    lineHeight: 12,
    fontFamily: 'GoogleSans-Bold',
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.55,
  },
  appGuidesCard: {
    marginTop: 12,
  },
  appGuidesHeader: {
    paddingTop: 12,
    paddingBottom: 10,
  },
  appGuidesTitle: {
    fontSize: 13.5,
    lineHeight: 18,
    fontFamily: 'GoogleSans-SemiBold',
    fontWeight: '600',
    color: '#0f172a',
  },
  appGuidesSubtitle: {
    fontSize: 11.5,
    lineHeight: 16,
    fontFamily: 'GoogleSans-Medium',
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  appGuidesRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 12,
  },
  appGuideTile: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  faqCard: {
    marginTop: 12,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
  },
  rowWithRibbon: {
    paddingTop: 18,
    paddingBottom: 13,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  iconSlot: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  rowTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  rowTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontFamily: 'GoogleSans-SemiBold',
    fontWeight: '600',
    color: '#0f172a',
  },
  rowSubtitle: {
    fontSize: 11.5,
    lineHeight: 16,
    fontFamily: 'GoogleSans-Medium',
    fontWeight: '500',
    color: '#64748b',
    marginTop: 2,
  },
  closeButton: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeLabel: {
    fontSize: 14,
    fontFamily: 'GoogleSans-SemiBold',
    fontWeight: '600',
    color: '#334155',
    letterSpacing: 0.15,
  },
});

export default HelpMenuSheet;
