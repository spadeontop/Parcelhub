import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { ScreenshotSourceApp } from '../../types/api';
import { ReceiptScanErrorState } from '../orders/CreateOrderReceiptCard';
import { InteractiveGuidePlayer } from '../onboarding/InteractiveGuidePlayer';
import {
  RECEIPT_ERROR_GUIDE_STEPS,
  SelectableGuideApp,
} from '../onboarding/receiptErrorGuideSteps';

const APP_TABS: readonly { id: SelectableGuideApp; label: string }[] = [
  { id: 'tiktok', label: 'TikTok' },
  { id: 'shopee', label: 'Shopee' },
  { id: 'lazada', label: 'Lazada' },
];

const WHY_EXPLANATION: Record<
  ReceiptScanErrorState['type'],
  Record<SelectableGuideApp, string>
> = {
  tracking_missing: {
    tiktok:
      "The tracking number isn't shown yet. Tap Total to expand it first.",
    shopee:
      "The tracking number isn't shown yet. Open your order details to see it.",
    lazada:
      "The tracking number isn't shown yet. Expand shipping info first.",
  },
  invalid_screenshot: {
    tiktok:
      'Upload a full screenshot of your TikTok order page with the tracking number visible.',
    shopee:
      'Upload a full screenshot of your Shopee order page with the tracking number visible.',
    lazada:
      'Upload a full screenshot of your Lazada order page with the tracking number visible.',
  },
};

function resolveInitialApp(sourceApp: ScreenshotSourceApp): SelectableGuideApp {
  return sourceApp === 'unknown' ? 'tiktok' : sourceApp;
}

interface ReceiptErrorGuideDialogProps {
  readonly error: ReceiptScanErrorState;
  readonly onClose: () => void;
}

const ReceiptErrorGuideDialog: React.FC<ReceiptErrorGuideDialogProps> = ({
  error,
  onClose,
}) => {
  const { height: windowHeight } = useWindowDimensions();
  const [selectedApp, setSelectedApp] = useState<SelectableGuideApp>(() =>
    resolveInitialApp(error.sourceApp)
  );

  const steps = RECEIPT_ERROR_GUIDE_STEPS[selectedApp];
  const previewHeight = Math.max(
    290,
    Math.min(390, Math.round(windowHeight * 0.44))
  );

  const heading =
    error.type === 'tracking_missing'
      ? 'Tracking number is missing'
      : "Couldn't read order details";

  const reason = WHY_EXPLANATION[error.type][selectedApp];

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

      <View style={styles.card}>
        <Text style={styles.title}>{heading}</Text>
        <Text style={styles.reason}>{reason}</Text>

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

        <InteractiveGuidePlayer steps={steps} frameHeight={previewHeight} />

        <TouchableOpacity
          activeOpacity={0.6}
          onPress={onClose}
          hitSlop={{ top: 8, bottom: 8, left: 24, right: 24 }}
          style={styles.gotItTouch}
        >
          <Text style={styles.gotItText}>Got it</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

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
  if (!visible || !error) return null;

  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
    >
      <ReceiptErrorGuideDialog
        key={error.sourceApp}
        error={error}
        onClose={onClose}
      />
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
    paddingBottom: 14,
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
  reason: {
    marginTop: 5,
    fontSize: 12.5,
    lineHeight: 17.5,
    color: '#64748b',
    textAlign: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    marginTop: 12,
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
  gotItTouch: {
    marginTop: 14,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 20,
  },
  gotItText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#215cd4',
  },
});
