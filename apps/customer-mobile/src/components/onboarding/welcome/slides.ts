import type { ShopAppOption, WelcomeSlide } from './types';

export const WELCOME_SLIDES: readonly WelcomeSlide[] = [
  {
    id: 'welcome-hero',
    kind: 'story',
    scene: 'welcome',
    theme: 'brand',
    eyebrow: 'HOW IT WORKS',
    title: 'Welcome to\nParcelHub',
    description: 'Shop online as usual. We handle the rest.',
    accentColor: '#215cd4',
    stageBg: '#215cd4',
    ctaLabel: 'See how it works',
  },
  {
    id: 'make-order',
    kind: 'story',
    scene: 'order',
    eyebrow: '01',
    title: 'You make the order',
    description:
      'Shop on your favorite app as usual, then log your parcel in ParcelHub with a quick receipt screenshot.',
    accentColor: '#215cd4',
    stageBg: '#eef4ff',
  },
  {
    id: 'leave-payment',
    kind: 'story',
    scene: 'payment',
    eyebrow: '02',
    title: 'Leave payment to us',
    description:
      'Settle your COD or hub fee upfront in the app so our team can pay the rider for you with zero hassle.',
    accentColor: '#215cd4',
    stageBg: '#eef4ff',
  },
  {
    id: 'hub-receive',
    kind: 'story',
    scene: 'hub_receive',
    eyebrow: '03',
    title: 'We receive it on your behalf',
    description:
      'Your courier drops the parcel at the hub. No more missed deliveries while you are at work or in class.',
    accentColor: '#215cd4',
    stageBg: '#eef4ff',
  },
  {
    id: 'notify-claim',
    kind: 'story',
    scene: 'notify_claim',
    eyebrow: '04',
    title: 'Get notified when it’s at the hub',
    description:
      'We ping you the moment your parcel is logged. Drop by anytime and show your QR pass to claim.',
    accentColor: '#215cd4',
    stageBg: '#eef4ff',
  },
  {
    id: 'shop-picker',
    kind: 'shop_picker',
    eyebrow: 'PERSONALIZE YOUR GUIDE',
    title: 'Where do you usually shop?',
    description:
      'Pick your main shopping app so we can tailor sample tracking numbers and receipt guides for you.',
    accentColor: '#215cd4',
  },
];

export const SHOP_APP_OPTIONS: readonly ShopAppOption[] = [
  {
    id: 'shopee',
    label: 'Shopee',
    tagline: 'SPX Express, J&T, Flash',
    samplePrefix: 'SPXPH048291042',
    accentColor: '#EE4D2D',
    tintBg: '#FFF1EE',
    badgeText: 'S',
  },
  {
    id: 'lazada',
    label: 'Lazada',
    tagline: 'LEX PH, J&T Express',
    samplePrefix: 'LEXPH928401736',
    accentColor: '#1E40AF',
    tintBg: '#EFF6FF',
    badgeText: 'L',
  },
  {
    id: 'tiktok',
    label: 'TikTok Shop',
    tagline: 'J&T, Flash, YTO Express',
    samplePrefix: 'JNT8291047261',
    accentColor: '#0F172A',
    tintBg: '#F1F5F9',
    badgeText: 'T',
  },
  {
    id: 'other',
    label: 'Other / Direct Courier',
    tagline: 'LBC, JRS, Ninja Van, etc.',
    samplePrefix: 'LBC910284719',
    accentColor: '#0D9488',
    tintBg: '#F0FDFA',
    badgeText: '+',
  },
];
