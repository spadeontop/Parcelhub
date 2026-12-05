import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Path } from 'react-native-svg';
import {
  PRIVACY_POLICY_DOC,
  TERMS_AND_CONDITIONS_DOC,
} from '../../constants/legalPolicies';

export type LegalPolicyTab = 'terms' | 'privacy';

interface LegalPolicyModalProps {
  visible: boolean;
  activeTab: LegalPolicyTab;
  onChangeTab: (tab: LegalPolicyTab) => void;
  onClose: () => void;
}

export const LegalPolicyModal: React.FC<LegalPolicyModalProps> = ({
  visible,
  activeTab,
  onChangeTab,
  onClose,
}) => {
  const { height: windowHeight } = useWindowDimensions();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [scrollY, setScrollY] = useState(0);

  // Stable modal height so switching tabs never resizes the card
  const modalHeight = Math.min(Math.max(Math.round(windowHeight * 0.62), 380), 500);

  useEffect(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    setScrollY(0);
  }, [activeTab, visible]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setScrollY(e.nativeEvent.contentOffset.y);
  };

  // Persistent right-side scroll indicator math
  const canScroll = contentHeight > viewportHeight + 1;
  const trackPadding = 12;
  const trackHeight = Math.max(viewportHeight - trackPadding * 2, 0);
  const thumbHeight = canScroll
    ? Math.max((viewportHeight / contentHeight) * trackHeight, 32)
    : trackHeight;
  const maxScroll = Math.max(contentHeight - viewportHeight, 1);
  const clampedScrollY = Math.min(Math.max(scrollY, 0), maxScroll);
  const maxThumbOffset = Math.max(trackHeight - thumbHeight, 0);
  const thumbOffset = canScroll ? (clampedScrollY / maxScroll) * maxThumbOffset : 0;

  const currentDoc =
    activeTab === 'terms' ? TERMS_AND_CONDITIONS_DOC : PRIVACY_POLICY_DOC;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center items-center px-5 py-8">
        {/* Darkened + Blurred Backdrop (tap outside to close) */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Dismiss policy modal"
        >
          <BlurView
            intensity={45}
            tint="dark"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: 'rgba(15, 23, 42, 0.72)' },
            ]}
          />
        </Pressable>

        {/* Stable-size Modal Card */}
        <View
          className="w-full max-w-sm bg-white rounded-2xl overflow-hidden shadow-2xl"
          style={{ height: modalHeight }}
        >
          {/* Header */}
          <View className="flex-row items-center justify-between px-5 pt-5 pb-3 border-b border-[#e2e8f0]">
            <Text className="text-[17px] font-bold text-[#0f172a] tracking-tight">
              Legal & Privacy
            </Text>
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              className="w-8 h-8 rounded-full items-center justify-center bg-[#f1f5f9]"
              accessibilityLabel="Close policy modal"
            >
              <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M18 6L6 18M6 6l12 12"
                  stroke="#475569"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* Pill Tab Switcher (matching FilterPillBar art direction) */}
          <View className="flex-row px-5 pt-3.5 pb-3 gap-2 border-b border-[#f1f5f9]">
            <TouchableOpacity
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: activeTab === 'terms' }}
              onPress={() => onChangeTab('terms')}
              className="flex-1 h-9 rounded-full items-center justify-center"
              style={{
                backgroundColor: activeTab === 'terms' ? '#2563eb' : '#ffffff',
                borderWidth: 1,
                borderColor: activeTab === 'terms' ? '#2563eb' : '#e2e8f0',
              }}
            >
              <Text
                className="text-[12.5px] font-semibold"
                style={{
                  color: activeTab === 'terms' ? '#ffffff' : '#334155',
                }}
              >
                Terms & Conditions
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: activeTab === 'privacy' }}
              onPress={() => onChangeTab('privacy')}
              className="flex-1 h-9 rounded-full items-center justify-center"
              style={{
                backgroundColor: activeTab === 'privacy' ? '#2563eb' : '#ffffff',
                borderWidth: 1,
                borderColor: activeTab === 'privacy' ? '#2563eb' : '#e2e8f0',
              }}
            >
              <Text
                className="text-[12.5px] font-semibold"
                style={{
                  color: activeTab === 'privacy' ? '#ffffff' : '#334155',
                }}
              >
                Privacy Policy
              </Text>
            </TouchableOpacity>
          </View>

          {/* Scrollable Content + Persistent Right-Side Scroll Indicator */}
          <View
            className="flex-1 relative"
            onLayout={(e) => setViewportHeight(e.nativeEvent.layout.height)}
          >
            <ScrollView
              ref={scrollViewRef}
              className="flex-1"
              contentContainerStyle={{
                paddingLeft: 20,
                paddingRight: 26,
                paddingTop: 14,
                paddingBottom: 18,
              }}
              showsVerticalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={handleScroll}
              onContentSizeChange={(_w, h) => setContentHeight(h)}
            >
              <View className="gap-4">
                {/* Document Title & Effective Date */}
                <View className="gap-1 pb-2 border-b border-[#f1f5f9]">
                  <Text className="text-[14px] font-bold text-[#0f172a]">
                    {currentDoc.title}
                  </Text>
                  <Text className="text-[11px] font-medium text-[#64748b]">
                    {currentDoc.effectiveDate}
                  </Text>
                  <Text className="text-[12px] text-[#475569] leading-[18.5px] mt-1.5">
                    {currentDoc.intro}
                  </Text>
                </View>

                {/* Numbered Sections */}
                {currentDoc.sections.map((section) => (
                  <View key={section.heading} className="gap-1.5">
                    <Text className="text-[12.5px] font-bold text-[#0f172a]">
                      {section.heading}
                    </Text>
                    {section.paragraphs.map((paragraph, idx) => (
                      <Text
                        key={idx}
                        className="text-[12px] text-[#475569] leading-[18.5px]"
                      >
                        {paragraph}
                      </Text>
                    ))}
                    {section.bullets && section.bullets.length > 0 && (
                      <View className="gap-1.5 mt-0.5 pl-1">
                        {section.bullets.map((bullet, idx) => (
                          <View key={idx} className="flex-row items-start gap-2">
                            <Text className="text-[12px] font-bold text-[#2563eb] leading-[18.5px]">
                              •
                            </Text>
                            <Text className="flex-1 text-[12px] text-[#475569] leading-[18.5px]">
                              {bullet}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </View>
            </ScrollView>

            {/* Always-visible Scroll Indicator Track & Thumb */}
            {trackHeight > 0 && (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: trackPadding,
                  bottom: trackPadding,
                  right: 8,
                  width: 4,
                  borderRadius: 999,
                  backgroundColor: '#e2e8f0',
                }}
              >
                <View
                  style={{
                    width: 4,
                    height: thumbHeight,
                    borderRadius: 999,
                    backgroundColor: canScroll ? '#2563eb' : '#cbd5e1',
                    transform: [{ translateY: thumbOffset }],
                  }}
                />
              </View>
            )}
          </View>

          {/* Footer */}
          <View className="px-5 py-3.5 border-t border-[#e2e8f0]">
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onClose}
              className="w-full h-12 rounded-xl bg-[#215cd4] items-center justify-center shadow-sm"
            >
              <Text className="text-white font-semibold text-sm tracking-wide">
                Done
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default LegalPolicyModal;
