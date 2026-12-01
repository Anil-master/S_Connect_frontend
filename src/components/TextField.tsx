import { forwardRef, useState, type ReactNode } from 'react';
import { TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

type Props = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  /** Fixed text or element before the input, behind a divider (e.g. "+91"). */
  prefix?: ReactNode;
  /** Visually hide the label (it is still read out). */
  hideLabel?: boolean;
};

export const TextField = forwardRef<TextInputInstance, Props>(function TextField(
  { label, error, hint, style, prefix, hideLabel, onFocus, onBlur, ...rest },
  ref,
) {
  const { colors, radii, spacing, typography } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.ink : colors.borderStrong;
  return (
    <View style={{ gap: spacing.sm }}>
      {hideLabel ? null : <AppText variant="strong">{label}</AppText>}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 56,
          backgroundColor: colors.surface,
          borderColor,
          borderWidth: focused || error ? 2 : 1.5,
          borderRadius: radii.md,
          paddingHorizontal: spacing.lg,
        }}
      >
        {prefix ? (
          <View
            style={{
              paddingRight: spacing.md,
              marginRight: spacing.md,
              borderRightWidth: 1.5,
              borderRightColor: colors.borderStrong,
            }}
          >
            {typeof prefix === 'string' ? (
              <AppText style={{ fontSize: 18, lineHeight: 24, fontWeight: '600' }}>
                {prefix}
              </AppText>
            ) : (
              prefix
            )}
          </View>
        ) : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
          style={[
            typography.body,
            {
              flex: 1,
              minHeight: 52,
              color: colors.ink,
              paddingVertical: spacing.sm,
            },
            style,
          ]}
        />
      </View>
      {error ? (
        <AppText variant="small" color="danger">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="small" color="textMuted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});
