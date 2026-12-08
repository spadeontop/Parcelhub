import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { SHOP_APP_OPTIONS } from './slides';
import type { ShopAppId } from './types';

interface ShopAppPickerSlideProps {
  selectedApp: ShopAppId;
  onSelectApp: (app: ShopAppId) => void;
}

export function ShopAppPickerSlide({
  selectedApp,
  onSelectApp,
}: ShopAppPickerSlideProps) {
  return (
    <View style={styles.list}>
      {SHOP_APP_OPTIONS.map((option) => {
        const isSelected = selectedApp === option.id;
        return (
          <Pressable
            key={option.id}
            onPress={() => onSelectApp(option.id)}
            style={({ pressed }) => [
              styles.card,
              isSelected && {
                borderColor: option.accentColor,
                backgroundColor: option.tintBg,
              },
              pressed && styles.cardPressed,
            ]}
          >
            <View
              style={[
                styles.badge,
                { backgroundColor: option.accentColor },
              ]}
            >
              <Text style={styles.badgeText}>{option.badgeText}</Text>
            </View>

            <View style={styles.info}>
              <Text style={styles.label}>{option.label}</Text>
              <Text style={styles.tagline}>{option.tagline}</Text>
              <Text style={styles.sample}>
                Sample: {option.samplePrefix}
              </Text>
            </View>

            <View
              style={[
                styles.radio,
                isSelected && {
                  borderColor: option.accentColor,
                  backgroundColor: option.accentColor,
                },
              ]}
            >
              {isSelected ? (
                <Check size={14} color="#FFFFFF" strokeWidth={3} />
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    width: '100%',
    maxWidth: 340,
    gap: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  info: {
    flex: 1,
  },
  label: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  tagline: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  sample: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginTop: 3,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
