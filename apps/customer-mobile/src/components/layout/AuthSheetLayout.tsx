import type { ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { AuthBrandHeader } from './AuthBrandHeader';
import { KeyboardAwareScrollView } from '../common/KeyboardAwareScrollView';

interface AuthSheetLayoutProps {
  children: ReactNode;
  onBack?: () => void;
  sheetStyle?: StyleProp<ViewStyle>;
}

export function AuthSheetLayout({ children, onBack, sheetStyle }: AuthSheetLayoutProps) {
  return (
    <View style={styles.root}>
      <KeyboardAwareScrollView
        lockScrollWhenKeyboardClosed
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <AuthBrandHeader onBack={onBack} />
        <View style={[styles.sheet, sheetStyle]}>{children}</View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2563eb' },
  content: { flexGrow: 1, backgroundColor: '#2563eb' },
  sheet: { flex: 1, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 16, paddingBottom: 28 },
});
