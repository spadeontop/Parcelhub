import React from 'react';
import { Animated } from 'react-native';
import { TimedQrPassView } from './TimedQrPassView';
import {
  ACTION_LABELS,
  FIELD_LABELS,
  PASS_COPY,
  SECTION_TITLES,
} from '../../constants/terminology';

interface ClaimPassViewProps {
  readonly ticketCode: string;
  readonly orderId: string;
  readonly hasOrderDetail: boolean;
  readonly productName: string;
  readonly change: number;
  readonly qrIdentifier: string;
  readonly timeFormatted: string;
  readonly isClaimed: boolean;
  readonly isReleaseExpired: boolean;
  readonly isExpiringSoon: boolean;
  readonly isRefreshingRelease: boolean;
  readonly isPullRefreshing: boolean;
  readonly passFadeAnim: Animated.Value;
  readonly passSlideAnim: Animated.Value;
  readonly onRefresh: () => void;
  readonly onRefreshRelease: () => void;
  readonly onReturnHome: () => void;
}

/**
 * Focused Ready-for-Release pickup pass delegating layout to TimedQrPassView.
 */
export const ClaimPassView: React.FC<ClaimPassViewProps> = ({
  ticketCode,
  orderId,
  hasOrderDetail,
  productName,
  change,
  qrIdentifier,
  timeFormatted,
  isClaimed,
  isReleaseExpired,
  isExpiringSoon,
  isRefreshingRelease,
  isPullRefreshing,
  passFadeAnim,
  passSlideAnim,
  onRefresh,
  onRefreshRelease,
  onReturnHome,
}) => (
  <TimedQrPassView
    ticketLabel={PASS_COPY.ticketCodeHeader}
    displayTicket={ticketCode || (hasOrderDetail ? orderId : '...')}
    qrIdentifier={qrIdentifier}
    timeFormatted={timeFormatted}
    isCompleted={isClaimed}
    isExpired={isReleaseExpired}
    isExpiringSoon={isExpiringSoon}
    completedLabel={PASS_COPY.claimCompletedLabel}
    expiredLabel={PASS_COPY.claimExpiredLabel}
    completedMessage={PASS_COPY.claimCompletedMessage}
    expiredMessage={PASS_COPY.claimExpiredMessage}
    activeMessage={PASS_COPY.showAtCounter}
    detailsTitle={SECTION_TITLES.orderDetails}
    productName={productName}
    amountLabel={FIELD_LABELS.cashChange}
    amountValue={change}
    muteZeroAmount
    reactivateLabel={ACTION_LABELS.refreshPickupPass}
    isReactivating={isRefreshingRelease}
    isPullRefreshing={isPullRefreshing}
    passFadeAnim={passFadeAnim}
    passSlideAnim={passSlideAnim}
    slideAxis="y"
    onRefresh={onRefresh}
    onReactivate={onRefreshRelease}
    onReturnHome={onReturnHome}
  />
);
