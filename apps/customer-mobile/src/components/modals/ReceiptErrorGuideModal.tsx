import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ScreenshotSourceApp } from '../../types/api';
import { ReceiptScanErrorState } from '../orders/CreateOrderReceiptCard';
import { InteractiveGuidePlayer } from '../onboarding/InteractiveGuidePlayer';
import { RECEIPT_ERROR_GUIDE_CONFIG } from '../onboarding/ReceiptErrorGuideStepPreview';

type SelectableGuideApp = Exclude<ScreenshotSourceApp, 'unknown'>;

const APP_TABS: readonly { id: SelectableGuideApp; label: string }[] = [
  { id: 'tiktok', label: 'TikTok' },
  { id: 'shopee', label: 'Shopee' },
  { id: 'lazada', label: 'Lazada' },
];

const APP_TITLES: Record<SelectableGuideApp, string> = {
  tiktok: 'How to get your TikTok receipt',
  shopee: 'How to get your Shopee receipt',
  lazada: 'How to get your Lazada receipt',
};

const APP_HINTS: Record<SelectableGuideApp, string> = {
  tiktok: 'Open your order, expand Total, and screenshot the full page.',
  shopee: 'Expand order details so the tracking number is visible.',
  lazada: 'Expand order details so the tracking number is visible.',
};

interface ReceiptErrorGuideModalProps {
  readonly visible: boolean;
  readonly error: ReceiptScanErrorState | null;
  readonly onClose: () => void;
  readonly onReplacePhoto: () => void;
}

export const ReceiptErrorGuideModal: React.FC<ReceiptErrorGuideModalProps> = ({
  visible,
  error,
  onClose,
  onReplacePhoto,
}) => {
  const initialApp: SelectableGuideApp =
    error?.sourceApp && error.sourceApp !== 'unknown'
      ? error.sourceApp
      : 'tiktok';

  const [selectedApp, setSelectedApp] =
    useState<SelectableGuideApp>(initialApp);

  useEffect(() => {
    if (visible) {
      setSelectedApp(
        error?.sourceApp && error.sourceApp !== 'unknown'
          ? error.sourceApp
          : 'tiktok'
      );
    }
  }, [visible, error]);

  if (!visible || !error) return null;

  const guide = RECEIPT_ERROR_GUIDE_CONFIG[selectedApp];
  const windowHeight = Dimensions.get('window').height;
  const previewHeight = Math.max(300, Math.min(410, Math.round(windowHeight * 0.46)));

  const reasonLabel =
    error.type === 'tracking_missing'
      ? 'Missing tracking number'
      : 'Wrong screenshot';

  const handleReplacePress = () => {
    onClose();
    onReplacePhoto();
  };

  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={styles.card}>
          {/* Top bar: concise reason pill + close icon */}
          <View style={styles.topRow}>
            <View style={styles.reasonPill}>
              <Text style={styles.reasonText}>{reasonLabel}</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.closeBtn}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="#64748b"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>{APP_TITLES[selectedApp]}</Text>
          <Text style={styles.subtitle}>{APP_HINTS[selectedApp]}</Text>

          {/* Compact app selector for instant switching */}
          <View style={styles.tabsRow}>
            {APP_TABS.map((tab) => {
              const active = tab.id === selectedApp;
              return (
                <TouchableOpacity
                  key={tab.id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedApp(tab.id)}
                  style={[styles.tab, active && styles.tabActive]}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Tall, focused animated guide player */}
          <InteractiveGuidePlayer
            steps={guide.steps}
            frameHeight={previewHeight}
          />

          {/* Clear next-step actions */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onClose}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>Close</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleReplacePress}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Replace Photo</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  card: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reasonPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  reasonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#dc2626',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 10,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12.5,
    color: '#64748b',
    marginTop: 3,
    lineHeight: 17,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 3,
    marginTop: 12,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: '#ffffff',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  tabTextActive: {
    color: '#0f172a',
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
  },
  secondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#475569',
  },
  primaryBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#215cd4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#ffffff',
  },
});
