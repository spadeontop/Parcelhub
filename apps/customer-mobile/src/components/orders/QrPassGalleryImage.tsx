import type { Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { HUB_INFO, PASS_COPY, SECTION_TITLES } from '../../constants/terminology';
import { formatPeso } from '../../utils/currency';
import { CARD_SHADOW } from '../common/cardStyles';
import { ParcelHubLogoSvg } from '../common/Icons';
import { OrderAmountRow, OrderProductBlock, OrderSectionCard } from './OrderDetailPrimitives';
import { QrCodeFrame } from './QrCodeFrame';

interface QrPassGalleryImageProps {
  captureRef: Ref<ViewShotRef>;
  ticketCode: string;
  qrValue: string;
  productName?: string;
  amountLabel: string;
  amount?: number;
}

export function QrPassGalleryImage({
  captureRef,
  ticketCode,
  qrValue,
  productName,
  amountLabel,
  amount,
}: QrPassGalleryImageProps) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.captureLayer}
    >
      <ViewShot
        ref={captureRef}
        options={{ format: 'png', result: 'tmpfile', fileName: 'parcelhub_pass', useRenderInContext: true }}
        style={styles.canvas}
      >
        <View className="flex-row items-center justify-center gap-3 px-5 py-6">
          <ParcelHubLogoSvg size={40} />
          <Text className="shrink text-center text-[20px] font-bold leading-[26px] tracking-tight text-white">
            {HUB_INFO.brandName}
          </Text>
        </View>
        <View className="rounded-t-[24px] bg-[#f1f5f9] px-4 pb-3 pt-4">
          <View
            className="mb-3.5 w-full items-center rounded-[20px] border border-[#edf2f7] bg-white p-5"
            style={CARD_SHADOW}
          >
            <View className="w-full items-center border-b border-[#f1f5f9] pb-4">
              <Text className="text-[11px] font-bold uppercase tracking-[0.65px] text-[#94a3b8]">
                {PASS_COPY.ticketCodeHeader}
              </Text>
              <Text className="mt-1 text-center font-mono text-[18px] font-bold tracking-[0.5px] text-[#0f172a]">
                {ticketCode}
              </Text>
            </View>
            <QrCodeFrame value={qrValue} />
            <Text className="max-w-[260px] text-center text-[12.5px] font-normal leading-[18px] text-[#64748b]">
              {PASS_COPY.showAtCounter}
            </Text>
          </View>
          {productName && (
            <OrderSectionCard title={SECTION_TITLES.orderDetails}>
              <OrderProductBlock productName={productName} withDivider={amount !== undefined} />
              {amount !== undefined && (
                <View className="pt-3.5">
                  <OrderAmountRow label={amountLabel} value={formatPeso(amount)} emphasized />
                </View>
              )}
            </OrderSectionCard>
          )}
        </View>
      </ViewShot>
    </View>
  );
}

const styles = StyleSheet.create({
  captureLayer: { position: 'absolute', top: 0, left: 0, right: 0 },
  canvas: { backgroundColor: '#2563eb' },
});
