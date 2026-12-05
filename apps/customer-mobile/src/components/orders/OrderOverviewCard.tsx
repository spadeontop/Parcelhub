import React from 'react';
import { View } from 'react-native';
import { OrderStatus } from '../../types/api';
import { formatPeso, formatPesoOrDash } from '../../utils/currency';
import { FIELD_LABELS, SECTION_TITLES } from '../../constants/terminology';
import {
  OrderAmountRow,
  OrderCodeBadge,
  OrderDetailRow,
  OrderProductBlock,
  OrderSectionCard,
} from './OrderDetailPrimitives';

interface OrderOverviewCardProps {
  readonly productName: string;
  readonly price: number;
  readonly amountReceived?: number | null;
  readonly recipientName: string;
  readonly trackingNumber: string;
  readonly status: OrderStatus;
  readonly change: number;
  readonly onCopyTracking: () => void;
}

/**
 * Displays Order Details and (once paid) Payment Summary cards on OrderDetailsScreen.
 * While unpaid, Amount Due sits cleanly inside Order Details to avoid a solo card.
 */
export const OrderOverviewCard: React.FC<OrderOverviewCardProps> = ({
  productName,
  price,
  amountReceived,
  recipientName,
  trackingNumber,
  status,
  change,
  onCopyTracking,
}) => {
  const isUnpaid = status === 'PAYMENT_REQUIRED' || status === 'PENDING_INITIALIZATION';
  const isClaimed = status === 'CLAIMED';
  const isPrepaid = price === 0;
  const paidDisplayAmount = amountReceived ?? price;
  const formattedPrice = isPrepaid ? FIELD_LABELS.prepaidBadge : formatPesoOrDash(price);
  const changeLabel = isClaimed ? FIELD_LABELS.changeReturned : FIELD_LABELS.cashChange;

  return (
    <View>
      <OrderSectionCard title={SECTION_TITLES.orderDetails}>
        <OrderProductBlock productName={productName} />

        <View className="pt-3.5 gap-3.5">
          <OrderDetailRow label={FIELD_LABELS.recipientName} value={recipientName} />
          <OrderDetailRow
            label={FIELD_LABELS.trackingNumber}
            value={<OrderCodeBadge code={trackingNumber} onCopy={onCopyTracking} />}
          />
        </View>

        {isUnpaid && (
          <View className="mt-4">
            <OrderAmountRow
              label={FIELD_LABELS.amountDue}
              value={formattedPrice}
              emphasized
              withTopDivider
            />
          </View>
        )}
      </OrderSectionCard>

      {!isUnpaid && (
        <OrderSectionCard title={SECTION_TITLES.paymentSummary}>
          <View className="mt-3.5 gap-3">
            {isPrepaid ? (
              <OrderAmountRow
                label={FIELD_LABELS.orderTotal}
                value={FIELD_LABELS.prepaidBadge}
                emphasized
              />
            ) : (
              <>
                <OrderAmountRow label={FIELD_LABELS.orderTotal} value={formattedPrice} />
                <OrderAmountRow label={FIELD_LABELS.amountPaid} value={formatPeso(paidDisplayAmount)} />
                <OrderAmountRow
                  label={changeLabel}
                  value={formatPeso(change)}
                  emphasized
                  tone={change > 0 ? 'default' : 'muted'}
                  withTopDivider
                />
              </>
            )}
          </View>
        </OrderSectionCard>
      )}
    </View>
  );
};
