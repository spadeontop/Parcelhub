import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

function TypingCaret() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => setVisible((current) => !current), 530);
    return () => clearInterval(timer);
  }, []);

  return <View style={[styles.caret, !visible && styles.caretHidden]} />;
}

interface VerificationCodeInputProps {
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
  length: number;
  autoFocus?: boolean;
}

export function VerificationCodeInput({
  value,
  onChangeText,
  onSubmit,
  length,
  autoFocus = false,
}: VerificationCodeInputProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(autoFocus);
  const activeIndex = Math.min(value.length, length - 1);

  useEffect(() => {
    if (!autoFocus) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 260);
    return () => clearTimeout(timer);
  }, [autoFocus]);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidHide', () => {
      inputRef.current?.blur();
      setFocused(false);
    });
    return () => sub.remove();
  }, []);

  const handlePress = () => {
    inputRef.current?.focus();
    setFocused(true);
  };

  return (
    <Pressable onPress={handlePress} style={styles.container}>
      <View aria-hidden pointerEvents="none" style={styles.cells}>
        {Array.from({ length }, (_, index) => {
          const digit = value[index];
          const active = focused && index === activeIndex;
          return (
            <View key={index} style={[styles.cell, digit && styles.filled, active && styles.active]}>
              {digit ? (
                <Text style={styles.digit}>{digit}</Text>
              ) : active ? (
                <TypingCaret />
              ) : null}
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        accessibilityLabel={`${length}-digit verification code`}
        autoFocus={autoFocus}
        autoComplete="off"
        caretHidden
        keyboardType="number-pad"
        onBlur={() => setFocused(false)}
        onChangeText={(text) => onChangeText(text.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)}
        onSubmitEditing={onSubmit}
        returnKeyType="done"
        style={[StyleSheet.absoluteFill, styles.input]}
        value={value}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { height: 54 },
  cells: { flex: 1, flexDirection: 'row', gap: 8 },
  cell: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderColor: '#e2e8f0',
    borderRadius: 12,
    borderWidth: 2,
  },
  filled: { backgroundColor: '#f8fafc', borderColor: '#cbd5e1' },
  active: { backgroundColor: '#fff', borderColor: '#2563eb' },
  digit: { color: '#0f172a', fontSize: 20, fontFamily: 'GoogleSans-Bold', includeFontPadding: false },
  caret: { width: 2, height: 22, backgroundColor: '#2563eb' },
  caretHidden: { opacity: 0 },
  input: {
    backgroundColor: 'transparent',
    color: 'transparent',
    opacity: 0,
    padding: 0,
  },
});
