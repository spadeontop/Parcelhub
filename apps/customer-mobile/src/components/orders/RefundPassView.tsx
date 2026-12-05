import React from 'react';
import { Animated } from 'react-native';
import { TimedQrPassView } from './TimedQrPassView';
import {
  ACTION_LABELS,
  FIELD_LABELS,
  PASS_COPY,
  SECTION_TITLES,
} from '../../constants/terminology';

interface RefundPassViewProps {
  readonly ticketCode: string;
  readonly orderId: string;
  readonly hasOrderDetail: boolean;
  readonly productName: string;
  readonly refundAmount: number;
  readonly qrIdentifier: string;
  readonly timeFormatted: string;
  readonly isRefunded?: boolean;
  readonly isRefundExpired: boolean;
  readonly isExpiringSoon: boolean;
  readonly isRefreshingRefund?: boolean;
  readonly isPullRefreshing: boolean;
  readonly passFadeAnim: Animated.Value;
  readonly passSlideAnim: Animated.Value;
  readonly onRefresh: () => void;
  readonly onRefreshRefund: () => void;
  readonly onReturnHome: () => void;
}

/**
 * Focused Ready-for-Refund pass delegating layout to TimedQrPassView.
 */
export const RefundPassView: React.FC<RefundPassViewProps> = ({
  ticketCode,
  orderId,
  hasOrderDetail,
  productName,
  refundAmount,
  qrIdentifier,
  timeFormatted,
  isRefunded = false,
  isRefundExpired,
  isExpiringSoon,
  isRefreshingRefund = false,
  isPullRefreshing,
  passFadeAnim,
  passSlideAnim,
  onRefresh,
  onRefreshRefund,
  onReturnHome,
}) => (
  <TimedQrPassView
    ticketLabel={PASS_COPY.ticketCodeHeader}
    displayTicket={ticketCode || (hasOrderDetail ? orderId : '...')}
    qrIdentifier={qrIdentifier}
    timeFormatted={timeFormatted}
    isCompleted={isRefunded}
    isExpired={isRefundExpired}
    isExpiringSoon={isExpiringSoon}
    completedLabel={PASS_COPY.refundCompletedLabel}
    expiredLabel={PASS_COPY.refundExpiredLabel}
    completedMessage={PASS_COPY.refundCompletedMessage}
    expiredMessage={PASS_COPY.refundExpiredMessage}
    activeMessage={PASS_COPY.showAtCounter}
    detailsTitle={SECTION_TITLES.refundDetails}
    productName={productName}
    amountLabel={FIELD_LABELS.refundAmount}
    amountValue={refundAmount}
    reactivateLabel={ACTION_LABELS.refreshRefundPass}
    isReactivating={isRefreshingRefund}
    isPullRefreshing={isPullRefreshing}
    passFadeAnim={passFadeAnim}
    passSlideAnim={passSlideAnim}
    slideAxis="x"
    onRefresh={onRefresh}
    onReactivate={onRefreshRefund}
    onReturnHome={onReturnHome}
  />
);

export default RefundPassView;
