/**
 * Single source of truth for ParcelHub Customer Mobile UI terminology.
 *
 * Rules:
 * - Two-noun domain boundary: "Order" = app record/transaction; "Parcel" = physical package.
 * - Always ASCII straight apostrophe in "Lily's Catering Hub".
 * - Title Case for titles, tabs, headers, fields, and button CTAs (short prepositions lowercase).
 * - Sentence case for descriptions, helpers, checkboxes, validation errors, and toasts.
 */

export const HUB_INFO = {
  brandName: 'ParcelHub',
  portalSubtitle: 'Customer Mobile Portal',
  name: "Lily's Catering Hub",
  counterTitle: "Lily's Catering Hub Counter",
  address: 'Yati, Liloan, Cebu, 6002',
  hours: 'Monday to Saturday, 8:00 AM – 6:00 PM',
  closedNotice: 'Closed on Sundays and hub holidays',
} as const;

export const NAV_LABELS = {
  home: 'Home',
  orders: 'Orders',
  alerts: 'Alerts',
  profile: 'Profile',
} as const;

export const SCREEN_TITLES = {
  orders: 'Orders',
  ordersEmptySubtitle: 'Order history',
  alerts: 'Alerts',
  alertsSubtitle: 'Activity Updates',
  profile: 'Profile',
  profileSubtitle: 'Account & Security',
  addOrder: 'Add Order',
  orderCreated: 'Order Created',
  paymentPass: 'Payment Pass',
  verificationPass: 'Verification Pass',
  orderQrPass: 'Order QR Pass',
  orderDetails: 'Order Details',
  readyToClaim: 'Ready to Claim',
  pickupPassSubtitle: 'Pickup Pass',
  readyForRefund: 'Ready for Refund',
  refundPassSubtitle: 'Refund Pass',
  cancelOrder: 'Cancel Order',
  orderCancelled: 'Order Cancelled',
  noRefundRequired: 'No Refund Required',
  orderRefunded: 'Order Refunded',
  refundCompleted: 'Refund Completed',
  faq: 'Help & FAQ',
  faqSubtitle: 'Answers & Hub Policy',
} as const;

export const PROGRESS_STAGES = [
  'Pay at Hub',
  'Awaiting Parcel',
  'Ready to Claim',
] as const;

export const PREPAID_PROGRESS_STAGES = [
  'Verify at Hub',
  'Awaiting Parcel',
  'Ready to Claim',
] as const;

export const FIELD_LABELS = {
  itemName: 'Item Name',
  itemNameNotShared: 'Item Name (Not Shared)',
  recipientName: 'Recipient Name',
  trackingNumber: 'Tracking Number',
  ticketCode: 'Ticket Code',
  paymentMethod: 'Payment Method',
  cashOnDelivery: 'Cash on Delivery',
  alreadyPaid: 'Already Paid',
  prepaidBadge: 'Prepaid',
  orderTotal: 'Order Total',
  amountDue: 'Amount Due',
  amountPaid: 'Amount Paid',
  cashChange: 'Cash Change',
  changeReturned: 'Change Returned',
  refundAmount: 'Refund Amount',
  refundReturned: 'Refund Returned',
  hubLocation: 'Hub Location',
  reason: 'Reason',
  // Auth & Profile fields
  firstName: 'First Name',
  lastName: 'Last Name',
  middleInitialOptional: 'Middle Initial (Optional)',
  middleInitialShort: 'M.I.',
  fullName: 'Full Name',
  emailAddress: 'Email Address',
  phoneNumber: 'Phone Number',
  password: 'Password',
  currentPassword: 'Current Password',
  newPassword: 'New Password',
  confirmPassword: 'Confirm Password',
  confirmNewPassword: 'Confirm New Password',
  verificationCode: 'Verification Code',
} as const;

export const SECTION_TITLES = {
  orderDetails: 'ORDER DETAILS',
  paymentSummary: 'PAYMENT SUMMARY',
  refundSummary: 'REFUND SUMMARY',
  refundDetails: 'REFUND DETAILS',
  orderTimeline: 'ORDER TIMELINE',
  receiptScreenshot: 'RECEIPT SCREENSHOT',
  itemToCancel: 'ORDER TO CANCEL',
  selectCancelReason: 'SELECT CANCELLATION REASON',
  additionalNotes: 'ADDITIONAL NOTES (OPTIONAL)',
  recentActivity: 'Recent Activity',
  howPickupWorks: 'How Pickup Works',
  contactAndDetails: 'CONTACT & DETAILS',
  securityAndSignIn: 'SECURITY & SIGN-IN',
  preferences: 'PREFERENCES',
} as const;

export const ACTION_LABELS = {
  addOrder: 'Add Order',
  createOrder: 'Create Order',
  completeOrder: 'Complete Order',
  payAtHub: 'Pay at Hub',
  verifyAtHub: 'Verify at Hub',
  showPaymentQr: 'Show Payment QR',
  showVerificationQr: 'Show Verification QR',
  claimParcel: 'Claim Parcel',
  openPickupPass: 'Open Pickup Pass',
  startClaim: 'Start Claim',
  refreshPickupPass: 'Refresh Pickup Pass',
  startRefund: 'Start Refund',
  refreshRefundPass: 'Refresh Refund Pass',
  viewDetails: 'View Details',
  viewProofOfDelivery: 'View Proof of Delivery',
  savePassToGallery: 'Save Pass to Gallery',
  cancelOrder: 'Cancel Order',
  confirmCancellation: 'Confirm Cancellation',
  cancellingOrder: 'Cancelling Order...',
  keepOrder: 'Keep Order',
  back: 'Back',
  returnToHome: 'Return to Home',
  // Auth & Modal actions
  signIn: 'Sign In',
  signUp: 'Sign Up',
  signOut: 'Sign Out',
  backToSignIn: 'Back to Sign In',
  sendCode: 'Send Code',
  verifyCode: 'Verify Code',
  resendCode: 'Resend Code',
  saveChanges: 'Save Changes',
  cancel: 'Cancel',
  deleteAccount: 'Delete Account',
  switchAccount: 'Switch',
} as const;

export const PASS_COPY = {
  savingToGallery: 'Saving…',
  savedToGallery: 'QR Pass Saved',
  galleryPermissionDenied: 'Allow photo gallery access in your device settings to save this QR pass.',
  galleryUnavailable: 'Open ParcelHub on your phone to save this QR pass to your photo gallery.',
  qrStillPreparing: 'The QR pass is still preparing. Try again in a moment.',
  gallerySaveFailed: 'Couldn’t save the QR pass. Try again.',
  ticketCodeHeader: 'TICKET CODE',
  statusHeader: 'STATUS',
  timeRemainingHeader: 'TIME REMAINING',
  readyToScan: 'Ready to Scan',
  orderUpdatedRedirecting: 'Order Updated — Opening Details...',
  showAtCounter: 'Show this QR pass at the hub counter when requested by staff.',
  claimCompletedLabel: 'Claimed',
  claimExpiredLabel: 'Pass Expired',
  claimCompletedMessage: 'Your parcel has been claimed. You can safely close this screen.',
  claimExpiredMessage: 'Pickup pass expired. Refresh below when you are at the hub counter.',
  refundCompletedLabel: 'Refunded',
  refundExpiredLabel: 'Pass Expired',
  refundCompletedMessage: 'Your refund is complete. You can safely close this screen.',
  refundExpiredMessage: 'Refund pass expired. Refresh below when you are at the hub counter.',
} as const;

export const ORDER_FALLBACKS = {
  untitledOrder: 'Untitled Order',
  recipient: 'Recipient',
  customerProfile: 'Customer Profile',
  dash: '—',
} as const;

/**
 * Shared sentinel error message thrown when a customer auth session is missing/expired.
 * Imported by AuthSessionContext, useCustomerOrders, and CreateOrderScreen so error suppression stays in lockstep.
 */
export const SESSION_EXPIRED_ERROR = 'Please sign in again';
