import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type ImageStyle,
} from 'react-native';
import { Check } from 'lucide-react-native';
import { SHOP_APP_OPTIONS } from './slides';
import type { ShopAppId } from './types';

interface ShopAppPickerSlideProps {
  selectedApps: readonly ShopAppId[];
  onToggleApp: (app: ShopAppId) => void;
}

const SHOP_LOGOS: Partial<
  Record<ShopAppId, { source: ImageSourcePropType; style: ImageStyle }>
> = {
  shopee: {
    source: require('../../../../assets/images/shop-logos/shopee.png'),
    style: { width: 95, height: 30 },
  },
  lazada: {
    source: require('../../../../assets/images/shop-logos/lazada.png'),
    style: { width: 114, height: 30 },
  },
  tiktok: {
    source: require('../../../../assets/images/shop-logos/tiktok-shop.png'),
    style: { width: 144, height: 26 },
  },
};

export function ShopAppPickerSlide({
  selectedApps,
  onToggleApp,
}: ShopAppPickerSlideProps) {
  return (
    <View style={styles.list}>
      {SHOP_APP_OPTIONS.map((option) => {
        const isSelected = selectedApps.includes(option.id);
        const logo = SHOP_LOGOS[option.id];

        return (
          <Pressable
            key={option.id}
            onPress={() => onToggleApp(option.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            style={styles.pressable}
          >
            {({ pressed }) => (
              <View
                style={[
                  styles.card,
                  isSelected && {
                    borderColor: option.accentColor,
                    borderWidth: 2,
                    backgroundColor: option.tintBg,
                  },
                  pressed && styles.cardPressed,
                ]}
              >
                <View style={styles.leftSlot}>
                  {logo ? (
                    <Image
                      source={logo.source}
                      style={logo.style}
                      resizeMode="contain"
                    />
                  ) : (
                    <Text
                      style={[
                        styles.otherLabel,
                        isSelected && { color: option.accentColor },
                      ]}
                    >
                      Other
                    </Text>
                  )}
                </View>

                <View
                  style={[
                    styles.checkBox,
                    isSelected && {
                      borderColor: option.accentColor,
                      backgroundColor: option.accentColor,
                    },
                  ]}
                >
                  {isSelected ? (
                    <Check size={14} color="#FFFFFF" strokeWidth={3.2} />
                  ) : null}
                </View>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    width: '100%',
    gap: 12,
  },
  pressable: {
    width: '100%',
  },
  card: {
    width: '100%',
    height: 70,
    paddingLeft: 22,
    paddingRight: 18,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  leftSlot: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'flex-start',
    overflow: 'hidden',
  },
  otherLabel: {
    fontSize: 19,
    fontFamily: 'GoogleSans-Bold',
    color: '#334155',
    letterSpacing: -0.3,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
