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

interface ReceiptErrorGuideModalProps {
  readonly visible: boolean;
  readonly error: ReceiptScanErrorState | null;
  readonly onClose: () => void;
}

export const ReceiptErrorGuideModal: React.FC<ReceiptErrorGuideModalProps> = ({
  visible,
  error,
  onClose,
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
  const previewHeight = Math.max(
    290,
    Math.min(390, Math.round(windowHeight * 0.44))
  );

  const heading =
    error.type === 'tracking_missing'
      ? 'Include the tracking number'
      : 'Use a full order receipt';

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
          <Text style={styles.title}>{heading}</Text>

          <View style={styles.tabsRow}>
            {APP_TABS.map((tab) => {
              const active = tab.id === selectedApp;
              return (
                <TouchableOpacity
                  key={tab.id}
                  activeOpacity={0.75}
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

          <InteractiveGuidePlayer
            steps={guide.steps}
            frameHeight={previewHeight}
          />

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onClose}
            style={styles.gotItBtn}
          >
            <Text style={styles.gotItBtnText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 356,
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 16,
  },
  title: {
    fontSize: 17.5,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  tabsRow: {
    flexDirection: 'row',
    marginTop: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  tabActive: {
    borderBottomColor: '#215cd4',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94a3b8',
  },
  tabTextActive: {
    color: '#215cd4',
    fontWeight: '700',
  },
  gotItBtn: {
    marginTop: 18,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#215cd4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gotItBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#ffffff',
  },
});
