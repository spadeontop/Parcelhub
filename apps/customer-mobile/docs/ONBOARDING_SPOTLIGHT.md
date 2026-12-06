# Customer Mobile — Animated Spotlight Onboarding

Modular, GPU-composited per-screen onboarding system for `apps/customer-mobile`. Each screen owns an independent, first-time-only tutorial (`TutorialPartId`) backed by deterministic mock data so brand-new accounts (`orders.length === 0`) see a consistent walkthrough without mutating real app state.

---

## 1. Architecture & File Map

| File | Responsibility |
| :--- | :--- |
| `src/context/SpotlightContext.tsx` | Root-level `SpotlightProvider` mounted inside `src/app/_layout.tsx`. Manages `startTour`, `startFirstTimeTour`, `hideSpotlight`, `isTutorialMode`, `activePartId`, `activeStepId`, and the cross-layout target registry (`registerTarget` / `measureRegisteredTarget`). |
| `src/components/onboarding/types.ts` | Shared contracts: `TutorialPartId`, `SpotlightShape` (`'circle' \| 'ellipse' \| 'rect'`), `SpotlightPlacement`, `SpotlightStep`, `SpotlightTargetRect`, `SpotlightTourEntry`. |
| `src/components/onboarding/AnimatedSpotlightOverlay.tsx` | Edge-to-edge GPU-composited spotlight scrim + interactive target hit zone + Android hardware Back dismissal. |
| `src/components/onboarding/SpotlightCalloutCard.tsx` | ParcelHub-native two-tone speech bubble (`GoogleSans` typography, auto above/below caret placement, `wide` mode, `renderContent` slot, `Back` / `Next` / `Skip` / `Got It`). |
| `src/components/onboarding/measureTargetRef.ts` | Shared `measureInWindow` helper for `collapsable={false}` View refs. |
| `src/components/onboarding/tutorialMockData.ts` | Typed `TUTORIAL_MOCK_ORDERS` (`CustomerOrderSummary[]`) fixtures for `HomeScreen`. |
| `src/components/onboarding/ReceiptScreenshotGuidePreview.tsx` | Borderless z-stacked Bad/Good WebP screenshot guide with synced `Shopee` / `TikTok` / `Lazada` toggle. |
| `src/components/onboarding/useCreateOrderTutorialDemo.ts` | Non-mutating live form demo hook for `CreateOrderScreen` (attach -> scanning spinner -> ready -> instant field fill). |
| `assets/onboarding/*.webp` | Heavily compressed WebP sample images (`receipt-sample-good.webp`, `receipt-sample-bad.webp`, `receipt-sample-thumb.webp`, ~15.7 KB total). |
| `src/utils/storage.ts` | Per-account persistence (`v1Storage.getSeenTutorials`, `markTutorialSeen`, `clearSeenTutorials` under `parcelhub_v1_seen_tutorials.<customerId>`). |

---

## 2. Rendering & Motion Strategy

### Root-Window Alignment
`SpotlightProvider` wraps the app root inside `src/app/_layout.tsx` as a sibling of `SafeAreaView` (rather than using `<Modal statusBarTranslucent>`). Both the target element and `AnimatedSpotlightOverlay` call `measureInWindow` in the same Android Activity window, eliminating status-bar vertical offsets and bottom white gaps.

### 60fps GPU-Composited Feathering (Zero Per-Frame SVG Redraws)
- **Circular targets (`shape: 'circle'`)**: A single static `200x200` `<RadialGradient>` SVG tile (`StaticFeatheredTile`, rasterized once on mount) flanked by 4 solid `#0f172a` curtains inside one `needsOffscreenAlphaCompositing` + `renderToHardwareTextureAndroid` wrapper.
- **Rectangular card targets (`shape: 'rect'`)**: A single static `200x200` SVG (`StaticFeatheredRectTile`) using 4 continuous native `<LinearGradient>` edges whose corner alpha composition `1 - (1 - a)(1 - b)` naturally forms smooth rounded corners with zero banding and zero cross-view seams.
- **Transforms only**: All entrance contraction, step-to-step gliding, and exit animations run on the UI thread via Reanimated `translateX`, `translateY`, `scaleX`, `scaleY`, and `opacity`.
- **Steady rectangular cards**: Only circular targets (e.g., center `+` CTA) use a subtle idle breathing pulse; rectangular card targets stay rock-steady once settled.

### Unclipped Callout Card & In-Place Group Locking
- `SpotlightCalloutCard` separates `shadowShell` (elevation/shadow) from `cardClip` (`overflow: 'hidden'`, `borderRadius: 20`) inside a padded bleed wrapper (`BLEED_X/TOP/BOTTOM`) so Android never clips rounded corners, shadows, or the flush SVG caret.
- Consecutive steps targeting the same element share `sameTargetGroup` (e.g., `'create-order-receipt'` for Bad -> Good), keeping the bubble mounted and steady in place while only the preview content swaps via z-axis opacity crossfade.
- Uses `StyleSheet.create` and `TouchableOpacity` (no dynamic NativeWind classes) to stay immune to NativeWind v4 `LinkingContext` issues.

---

## 3. Single-Boundary Mock Data Pattern

Never scatter `if (isTutorialMode)` checks inside child components, duplicate screens, or mutate `OrderContext` / `OrderDraftContext` / storage.

Instead, swap data at **one top-level boundary** per screen:

```ts
// HomeScreen.tsx
const { isTutorialMode } = useSpotlight();
const displayOrders = isTutorialMode ? TUTORIAL_MOCK_ORDERS : orders;
```

```ts
// CreateOrderScreen.tsx
const tutorialDemo = useCreateOrderTutorialDemo(activePartId, activeStepId);
const displayProduct = tutorialDemo.isActive ? tutorialDemo.product : product;
```

When a tour finishes, is skipped, or is dismissed via hardware Back, `isTutorialMode` immediately flips to `false` and the screen snaps back to real user state with zero cleanup needed.

---

## 4. Implemented Per-Part Tutorials

| Part ID | Screen | Gating | Steps |
| :--- | :--- | :--- | :--- |
| `'home'` | `HomeScreen.tsx` | First-time only (`orders.length === 0` + unseen in `v1Storage`) | **1.** Active Parcel Card (`rect`, below) -> **2.** Status Buckets (`rect`, below) -> **3.** Center `+` Add Order button in `BottomNav` (`circle`, above, registered as `'bottom-nav-add-order'`). |
| `'create_order'` | `CreateOrderScreen.tsx` | First-time only (`orders.length === 0` + unseen in `v1Storage`) | **1.** Avoid This Screenshot (`rect`, `wide`, Bad WebP) -> **2.** Use This Screenshot (`rect`, `wide`, Good WebP + live attach/scan demo) -> **3.** Review Order Details (`rect`, instant filled fields). |

---

## 5. Adding a New Screen Tutorial or Manual Replay

### Adding a New Per-Part Tutorial (e.g. `orders` or `alerts`)
1. Wrap each target element in `<View ref={targetRef} collapsable={false}>`.
2. Define a `SpotlightTourEntry[]` array using `measureTargetRef(targetRef)`.
3. Call `startFirstTimeTour({ customerId, partId: 'orders', entries, useMockData: true })` inside a `useEffect` gated on `activeScreen === 'transactions' && !isLoading && orders.length === 0`.

### Wiring a Manual Replay Trigger Later
`startTour` bypasses first-time storage checks and can be called directly from a Help / FAQ button or screen `?` icon:

```ts
startTour({
  partId: 'home',
  entries: homeTourEntries,
  useMockData: true,
});
```

To reset all persisted tutorial flags for an account (e.g., from a Settings or QA menu), call `await v1Storage.clearSeenTutorials(customer.id)`.

---

## 6. Swapping Provider Sample Screenshots

`PROVIDER_GUIDES` in `src/components/onboarding/ReceiptScreenshotGuidePreview.tsx` maps each provider (`shopee`, `tiktok`, `lazada`) to its own `goodImage` and `badImage` WebP assets. Keep cropped screenshots around `580px` wide at WebP quality `65` (~`5-10 KB` per image) with white background so `resizeMode="contain"` renders cleanly without edge cropping.
