import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

export interface AccountCardProps {
  email: string;
  rightSlot?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shared account identity card with single-line truncated email and optional right-side slot.
 */
export function AccountCard({ email, rightSlot, style }: AccountCardProps) {
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.email} numberOfLines={1} ellipsizeMode="tail">
        {email}
      </Text>
      {rightSlot}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: '#fff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  email: {
    flex: 1,
    flexShrink: 1,
    color: '#1e293b',
    fontFamily: 'GoogleSans-SemiBold',
    fontSize: 15,
  },
});
