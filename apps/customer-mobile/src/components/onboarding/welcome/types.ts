export type ShopAppId = 'shopee' | 'lazada' | 'tiktok' | 'other';

export type WelcomeSceneId = 'order' | 'payment' | 'hub_receive' | 'notify_claim';

export interface WelcomeStorySlide {
  id: string;
  kind: 'story';
  scene: WelcomeSceneId;
  eyebrow: string;
  title: string;
  description: string;
  accentColor: string;
  stageBg: string;
}

export interface WelcomePickerSlide {
  id: string;
  kind: 'shop_picker';
  eyebrow: string;
  title: string;
  description: string;
  accentColor: string;
}

export type WelcomeSlide = WelcomeStorySlide | WelcomePickerSlide;

export interface ShopAppOption {
  id: ShopAppId;
  label: string;
  tagline: string;
  samplePrefix: string;
  accentColor: string;
  tintBg: string;
  badgeText: string;
}

export interface WelcomeOnboardingResult {
  preferredShopApp: ShopAppId;
}

export interface WelcomeOnboardingFlowProps {
  /** Initial highlighted shopping app on the personalization slide. */
  initialShopApp?: ShopAppId;
  /** Called when the user finishes the flow and taps Get Started. */
  onComplete: (result: WelcomeOnboardingResult) => void;
  /** Called when the user taps Skip at any point. */
  onSkip: () => void;
}
