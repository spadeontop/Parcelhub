import React, { useEffect, useState, useMemo } from 'react';
import { BackHandler, View, Text, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path } from 'react-native-svg';
import { useNavigationUi } from '../../context/NavigationAndUiContext';
import { AppHeader } from '../layout/AppHeader';
import { MOTION_EASING } from '../common/motion';
import { HUB_INFO, SCREEN_TITLES } from '../../constants/terminology';

export type FaqCategory = 'All' | 'Ordering' | 'Payment' | 'Claiming' | 'Safety & Account';

export interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'All'>;
  question: string;
  answer: string;
}

const FAQ_CATEGORIES: readonly FaqCategory[] = [
  'All',
  'Ordering',
  'Payment',
  'Claiming',
  'Safety & Account',
];

const FAQS_DATA: readonly FaqItem[] = [
  // Ordering Flow
  {
    id: 'faq-ord-1',
    category: 'Ordering',
    question: 'How do I create a new order in ParcelHub?',
    answer:
      'Tap the "+ Add Order" button in the bottom navigation bar (or "Add Order" on your Home screen). Upload a screenshot of your delivery receipt or shipping details from Shopee, Lazada, or TikTok Shop so your details auto-fill. Verify your Item Name (Not Shared) — which is kept private from staff and admin — along with Recipient Name, Payment Method (Cash on Delivery or Already Paid), and Tracking Number, then tap "Create Order".',
  },
  {
    id: 'faq-ord-2',
    category: 'Ordering',
    question: 'Why do I need to attach a receipt screenshot?',
    answer:
      `The receipt screenshot serves as proof of your item details, tracking number, and order total. ParcelHub automatically compresses it into a lightweight WebP image under 110KB so ${HUB_INFO.name} staff can quickly verify your parcel when the courier arrives.`,
  },
  {
    id: 'faq-ord-3',
    category: 'Ordering',
    question: 'Can I cancel my order after creating it?',
    answer:
      'Yes. You can cancel an unpaid order directly from Order Details with no refund needed. If you have already paid at the hub and your order is in "Awaiting Parcel" status, you can still cancel and claim your cash refund at the hub counter.',
  },
  {
    id: 'faq-ord-4',
    category: 'Ordering',
    question: 'What shopping platforms are supported?',
    answer:
      'ParcelHub supports deliveries from major e-commerce platforms including Shopee, Lazada, and TikTok Shop, as well as couriers like SPX, J&T Express, Flash Express, LEX, and LBC. Just make sure your screenshot clearly shows the Tracking Number.',
  },

  // Payment Flow
  {
    id: 'faq-pay-1',
    category: 'Payment',
    question: 'Why does my order say "Pay at Hub" (or "Unpaid")?',
    answer:
      `For Cash on Delivery orders, your order stays in "Pay at Hub" until you deposit the cash at ${HUB_INFO.name} counter. Once staff scans your Payment Pass and verifies payment, your status updates to "Awaiting Parcel".`,
  },
  {
    id: 'faq-pay-2',
    category: 'Payment',
    question: 'Where and how do I pay at the hub?',
    answer:
      `Visit ${HUB_INFO.name} in ${HUB_INFO.address}. Open your order, tap "Show Payment QR" to display your Payment Pass (or share your Ticket Code), and hand over the cash deposit. Staff will verify it in real time.`,
  },
  {
    id: 'faq-pay-3',
    category: 'Payment',
    question: 'What if my parcel is already paid online (prepaid)?',
    answer:
      `Select "Already Paid" under Payment Method when creating your order. Your Order Total will show as "Prepaid" with no cash needed. Simply show your Verification Pass ("Show Verification QR") at ${HUB_INFO.name} counter once so staff can verify your order and move it to "Awaiting Parcel".`,
  },
  {
    id: 'faq-pay-4',
    category: 'Payment',
    question: 'What if I am owed cash change?',
    answer:
      'If the cash you paid at the hub is higher than your Order Total, the difference is tracked as "Cash Change" on Order Details. Staff will return your change when you claim your parcel.',
  },
  {
    id: 'faq-pay-5',
    category: 'Payment',
    question: 'How do refunds work if I cancel a paid order?',
    answer:
      `If you cancel an order while it is in "Awaiting Parcel" status, your order moves to "Ready for Refund". When you are physically at ${HUB_INFO.name} counter, open Order Details, tap "Start Refund", and show your 5-minute Refund Pass QR to staff to collect your cash.`,
  },

  // Claiming Flow
  {
    id: 'faq-clm-1',
    category: 'Claiming',
    question: 'How do I know when my parcel is ready to claim?',
    answer:
      `When the courier drops off your parcel at ${HUB_INFO.name}, staff inspects it, uploads a Proof of Delivery photo, and logs it in. You will receive an alert in your Alerts tab, and your order status changes to "Ready to Claim".`,
  },
  {
    id: 'faq-clm-2',
    category: 'Claiming',
    question: 'When should I tap "Start Claim"?',
    answer:
      `Only tap "Start Claim" when you are physically standing at ${HUB_INFO.name} counter. Starting a claim activates a live 5-minute Pickup Pass QR for staff to retrieve and release your parcel.`,
  },
  {
    id: 'faq-clm-3',
    category: 'Claiming',
    question: 'What happens if the 5-minute Pickup Pass timer expires?',
    answer:
      'Your parcel remains safely held at the hub. Simply tap "Refresh Pickup Pass" when you are at the counter to activate a fresh 5-minute timer.',
  },
  {
    id: 'faq-clm-4',
    category: 'Claiming',
    question: 'Can I save my Payment, Verification, or Order QR Pass offline?',
    answer:
      'Yes. On the Payment Pass, Verification Pass, or Order QR Pass screen, tap "Save Pass to Gallery" to save an offline copy of your QR code to your photo gallery, or tap your Ticket Code to copy it. Your item name is hidden by default with an eye toggle for privacy.',
  },
  {
    id: 'faq-clm-5',
    category: 'Claiming',
    question: 'What is my Ticket Code (e.g., 941-53N)?',
    answer:
      'Your Ticket Code is a short code assigned to your order. If the counter scanner is busy, staff can type your Ticket Code into their terminal to verify payment, release your parcel, or process a refund.',
  },

  // Safety & Account Flow
  {
    id: 'faq-sec-1',
    category: 'Safety & Account',
    question: 'How do I check if my parcel arrived intact?',
    answer:
      'Open Order Details and tap "View Proof of Delivery" under the Order Timeline. This shows the verification photo taken by hub staff when the courier handed over your parcel.',
  },
  {
    id: 'faq-sec-2',
    category: 'Safety & Account',
    question: 'What is my 4-digit MPIN used for?',
    answer:
      'Your 4-digit MPIN secures your account and lets you sign back in quickly without re-entering your email address and password every time.',
  },
  {
    id: 'faq-sec-3',
    category: 'Safety & Account',
    question: `Where is ${HUB_INFO.name} located and what are the hours?`,
    answer:
      `${HUB_INFO.name} is located at ${HUB_INFO.address}. Counter hours are ${HUB_INFO.hours} (${HUB_INFO.closedNotice.toLowerCase()}). Counter payments, pickups, and refunds are processed during these hours.`,
  },
  {
    id: 'faq-sec-4',
    category: 'Safety & Account',
    question: 'What should I do if my account is suspended?',
    answer:
      `If your account is suspended from creating new orders, a notice will appear on your Home screen. Please visit ${HUB_INFO.name} counter with a valid government ID to resolve the issue.`,
  },
];

export interface FaqScreenProps {
  onBack?: () => void;
}

export const FaqScreen: React.FC<FaqScreenProps> = ({ onBack }) => {
  const { activeScreen, goBack } = useNavigationUi();
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('All');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const handleBack = onBack ?? goBack;

  useEffect(() => {
    if (activeScreen !== 'faq') return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, [activeScreen, handleBack]);

  const toggleFaq = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredFaqs = useMemo(() => {
    if (selectedCategory === 'All') return FAQS_DATA;
    return FAQS_DATA.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <View style={{ flex: 1, backgroundColor: '#2563eb' }} className="flex-1 bg-[#2563eb]">
      <StatusBar style="light" />

      {/* Header component */}
      <AppHeader
        title={SCREEN_TITLES.faq}
        subtitle={SCREEN_TITLES.faqSubtitle}
        showBackButton
        centerTitle
        onBack={handleBack}
      />

      {/* Main Sheet */}
      <View
        style={{
          flex: 1,
          backgroundColor: '#f1f5f9',
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          overflow: 'hidden',
        }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: 20,
            paddingHorizontal: 16,
            paddingBottom: 40,
            gap: 14,
          }}
        >
          {/* FAQ introduction */}
          <View style={{ gap: 4, width: '100%' }}>
            <Text
              style={{
                fontWeight: '700',
                fontSize: 22,
                lineHeight: 28,
                color: '#24364b',
              }}
            >
              How can we help?
            </Text>
            <Text
              style={{
                fontWeight: '400',
                fontSize: 14,
                lineHeight: 20,
                color: '#64748b',
              }}
            >
              Learn about creating orders, paying at the hub, QR passes, and parcel claims.
            </Text>
          </View>

          {/* Category Filter Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
          >
            {FAQ_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  activeOpacity={0.7}
                  onPress={() => setSelectedCategory(cat)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 9999,
                    backgroundColor: isSelected ? '#2563eb' : '#ffffff',
                    borderWidth: 1,
                    borderColor: isSelected ? '#2563eb' : '#e2e8f0',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: isSelected ? '700' : '600',
                      color: isSelected ? '#ffffff' : '#475569',
                    }}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Accordion FAQ Cards List */}
          {(() => {
            const renderFaqCard = (faq: FaqItem, showCategoryBadge: boolean) => {
              const isOpen = Boolean(expandedIds[faq.id]);
              return (
                <Animated.View
                  key={faq.id}
                  layout={LinearTransition.duration(220).easing(MOTION_EASING.gcash)}
                >
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => toggleFaq(faq.id)}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 16,
                      padding: 16,
                      gap: isOpen ? 12 : 0,
                      shadowColor: '#215cd4',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.04,
                      shadowRadius: 10,
                      elevation: 1,
                      borderWidth: 1,
                      borderColor: '#f1f5f9',
                    }}
                  >
                    {/* Question Row */}
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        width: '100%',
                      }}
                    >
                      <View style={{ flex: 1, gap: 4 }}>
                        {showCategoryBadge && (
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View
                              style={{
                                backgroundColor: '#eff6ff',
                                paddingHorizontal: 8,
                                paddingVertical: 2,
                                borderRadius: 6,
                              }}
                            >
                              <Text
                                style={{
                                  fontSize: 10,
                                  fontWeight: '700',
                                  color: '#2563eb',
                                  textTransform: 'uppercase',
                                  letterSpacing: 0.5,
                                }}
                              >
                                {faq.category}
                              </Text>
                            </View>
                          </View>
                        )}
                        <Text
                          style={{
                            fontWeight: '700',
                            fontSize: 14,
                            lineHeight: 20,
                            color: isOpen ? '#2563eb' : '#1e293b',
                          }}
                        >
                          {faq.question}
                        </Text>
                      </View>

                      {/* Chevron Icon (Up for collapse, Down for expand) */}
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: 12,
                          backgroundColor: isOpen ? '#eff6ff' : '#f8fafc',
                        }}
                      >
                        {isOpen ? (
                          <Svg width={14} height={14} viewBox="0 0 20 20" fill="none">
                            <Path
                              d="M5 12.5L10 7.5L15 12.5"
                              stroke="#2563eb"
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </Svg>
                        ) : (
                          <Svg width={14} height={14} viewBox="0 0 20 20" fill="none">
                            <Path
                              d="M5 7.5L10 12.5L15 7.5"
                              stroke="#64748b"
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </Svg>
                        )}
                      </View>
                    </View>

                    {/* Expanded Answer Content */}
                    {isOpen && (
                      <Animated.View
                        entering={FadeIn.duration(180).easing(MOTION_EASING.gcash)}
                        style={{ gap: 12 }}
                      >
                        <View style={{ height: 1, backgroundColor: '#f1f5f9', width: '100%' }} />
                        <Text
                          style={{
                            fontWeight: '400',
                            fontSize: 13.5,
                            lineHeight: 21,
                            color: '#475569',
                          }}
                        >
                          {faq.answer}
                        </Text>
                      </Animated.View>
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            };

            if (selectedCategory === 'All') {
              const sections = FAQ_CATEGORIES.filter(
                (cat): cat is Exclude<FaqCategory, 'All'> => cat !== 'All'
              );
              return sections.map((section, idx) => {
                const items = FAQS_DATA.filter((item) => item.category === section);
                if (items.length === 0) return null;
                return (
                  <View key={section} style={{ gap: 10, marginTop: idx === 0 ? 2 : 8 }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: '#64748b',
                        textTransform: 'uppercase',
                        letterSpacing: 0.6,
                        paddingHorizontal: 4,
                      }}
                    >
                      {section}
                    </Text>
                    {items.map((faq) => renderFaqCard(faq, false))}
                  </View>
                );
              });
            }

            return filteredFaqs.map((faq) => renderFaqCard(faq, true));
          })()}

          {/* Hub Counter Info Footer Card */}
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8f0',
              marginTop: 10,
              gap: 8,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: '#10b981',
                }}
              />
              <Text style={{ fontSize: 12, fontFamily: 'GoogleSans-Bold', fontWeight: '700', color: '#1e293b' }}>
                {HUB_INFO.counterTitle}
              </Text>
            </View>
            <Text style={{ fontSize: 12, fontFamily: 'GoogleSans-Regular', color: '#64748b', lineHeight: 18 }}>
              {`Location: ${HUB_INFO.address}\nHours: ${HUB_INFO.hours}\n${HUB_INFO.closedNotice}`}
            </Text>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

export default FaqScreen;
