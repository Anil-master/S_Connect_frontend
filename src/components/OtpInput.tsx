import { useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

/**
 * Digit boxes backed by one hidden input, so paste and SMS autofill (iOS oneTimeCode / Android
 * sms-otp) fill all boxes at once. Default: the 6-digit sign-in OTP; `length={4}` + `large` is the
 * booking start code.
 */
export function OtpInput({
  value,
  onChange,
  autoFocus,
  length = 6,
  label = 'One-time code',
  large,
  testID = 'otp-input',
  oneTimeCode = true,
}: {
  value: string;
  onChange: (code: string) => void;
  autoFocus?: boolean;
  length?: number;
  label?: string;
  large?: boolean;
  testID?: string;
  /** Offer SMS autofill (sign-in only; a start code is read from the other person's phone). */
  oneTimeCode?: boolean;
}) {
  const { colors, radii } = useTheme();
  const ref = useRef<TextInputInstance>(null);
  const digits = value.split('');
  const LENGTH = length;
  return (
    <Pressable
      onPress={() => ref.current?.focus()}
      accessibilityRole="none"
      accessibilityLabel={`${label}, ${value.length} of ${LENGTH} digits entered`}
    >
      <View style={[styles.row, large ? { justifyContent: 'center', gap: 12 } : null]}>
        {Array.from({ length: LENGTH }, (_, i) => {
          const active = i === Math.min(value.length, LENGTH - 1);
          const filled = !!digits[i];
          return (
            <View
              key={i}
              style={[
                styles.box,
                large ? styles.large : null,
                {
                  borderRadius: radii.md,
                  borderColor: active ? colors.ink : filled ? colors.borderStrong : colors.border,
                  borderWidth: active ? 2 : 1.5,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <AppText
                maxFontSizeMultiplier={1.2}
                style={{
                  fontSize: large ? 38 : 26,
                  lineHeight: large ? 46 : 32,
                  fontWeight: '800',
                  color: colors.ink,
                }}
              >
                {digits[i] ?? ''}
              </AppText>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, LENGTH))}
        keyboardType="number-pad"
        textContentType={oneTimeCode ? 'oneTimeCode' : 'none'}
        autoComplete={oneTimeCode ? 'sms-otp' : 'off'}
        maxLength={LENGTH}
        autoFocus={autoFocus}
        caretHidden
        style={styles.hidden}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  box: {
    flex: 1,
    maxWidth: 56,
    aspectRatio: 0.82,
    alignItems: 'center',
    justifyContent: 'center',
  },
  large: { maxWidth: 72, aspectRatio: 0.84 },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
