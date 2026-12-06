import React, { createContext, useContext, useLayoutEffect, type ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { AuthBrandHeader } from './AuthBrandHeader';
import { KeyboardAwareScrollView } from '../common/KeyboardAwareScrollView';

export interface AuthHeaderConfig {
  subtitle?: string;
  onBack?: () => void;
}

export interface AuthFlowHeaderContextValue {
  syncHeader: (config: AuthHeaderConfig) => void;
}

export const AuthFlowHeaderContext =
  createContext<AuthFlowHeaderContextValue | null>(null);

interface AuthSheetLayoutProps {
  children: ReactNode;
  onBack?: () => void;
  sheetStyle?: StyleProp<ViewStyle>;
}

export function AuthSheetLayout({ children, onBack, sheetStyle }: AuthSheetLayoutProps) {
  const authFlowHeader = useContext(AuthFlowHeaderContext);

  useLayoutEffect(() => {
    if (!authFlowHeader) return;
    authFlowHeader.syncHeader({ onBack });
  }, [authFlowHeader, onBack]);

  if (authFlowHeader) {
    const flattenedSheet = StyleSheet.flatten(sheetStyle);
    const sheetBackgroundColor =
      typeof flattenedSheet?.backgroundColor === 'string'
        ? flattenedSheet.backgroundColor
        : '#fff';

    return (
      <KeyboardAwareScrollView
        lockScrollWhenKeyboardClosed
        showsVerticalScrollIndicator={false}
        style={[styles.embeddedScroll, { backgroundColor: sheetBackgroundColor }]}
        contentContainerStyle={[styles.embeddedContent, styles.embeddedSheet, sheetStyle]}
      >
        {children}
      </KeyboardAwareScrollView>
    );
  }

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
  embeddedScroll: { flex: 1 },
  embeddedContent: { flexGrow: 1 },
  embeddedSheet: { backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 28 },
});
