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
import type { ShopAppId, ShopAppOption } from './types';

interface ShopAppPickerSlideProps {
  selectedApps: readonly ShopAppId[];
  onToggleApp: (app: ShopAppId) => void;
}

const SHOP_LOGOS: Partial<
  Record<ShopAppId, { source: ImageSourcePropType; style: ImageStyle }>
> = {
  shopee: {
    source: require('../../../../assets/images/shop-logos/shopee.png'),
    style: { width: 102, height: 32 },
  },
  lazada: {
    source: require('../../../../assets/images/shop-logos/lazada.png'),
    style: { width: 112, height: 30 },
  },
  tiktok: {
    source: require('../../../../assets/images/shop-logos/tiktok-shop.png'),
    style: { width: 124, height: 22 },
  },
};

const ROWS: readonly (readonly ShopAppOption[])[] = [
  SHOP_APP_OPTIONS.slice(0, 2),
  SHOP_APP_OPTIONS.slice(2, 4),
];

export function ShopAppPickerSlide({
  selectedApps,
  onToggleApp,
}: ShopAppPickerSlideProps) {
  const count = selectedApps.length;

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {ROWS.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.row}>
            {row.map((option) => {
              const isSelected = selectedApps.includes(option.id);
              const logo = SHOP_LOGOS[option.id];

              return (
                <Pressable
                  key={option.id}
                  onPress={() => onToggleApp(option.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected }}
                  style={styles.pressableCell}
                >
                  {({ pressed }) => (
                    <View
                      style={[
                        styles.tile,
                        isSelected && {
                          borderColor: option.accentColor,
                          borderWidth: 2,
                          backgroundColor: option.tintBg,
                        },
                        pressed && styles.tilePressed,
                      ]}
                    >
                      {isSelected ? (
                        <View
                          style={[
                            styles.checkBadge,
                            { backgroundColor: option.accentColor },
                          ]}
                        >
                          <Check size={13} color="#FFFFFF" strokeWidth={3.2} />
                        </View>
                      ) : null}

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
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <Text style={[styles.hint, count > 0 && styles.hintActive]}>
        {count === 0
          ? 'Tap all that apply'
          : count === 1
            ? '1 app selected'
            : `${count} apps selected`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  grid: {
    width: '100%',
    gap: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 14,
  },
  pressableCell: {
    flex: 1,
  },
  tile: {
    width: '100%',
    height: 112,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  tilePressed: {
    opacity: 0.9,
    transform: [{ scale: 0.97 }],
  },
  checkBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otherLabel: {
    fontSize: 19,
    fontFamily: 'GoogleSans-Bold',
    color: '#334155',
    letterSpacing: -0.3,
  },
  hint: {
    fontSize: 13,
    fontFamily: 'GoogleSans-Medium',
    color: '#94A3B8',
  },
  hintActive: {
    color: '#215cd4',
  },
});
