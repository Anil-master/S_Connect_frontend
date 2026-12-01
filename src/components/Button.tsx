import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Icon, type LucideIcon } from './Icon';

/**
 * primary = coral filled · navy = navy filled · secondary = white with border ·
 * danger = red outlined (safety actions) · ghost = text only · dev = dashed, development only.
 */
export type ButtonVariant = 'primary' | 'navy' | 'secondary' | 'danger' | 'ghost' | 'dev';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
  /** Spoken label when it should differ from the visible title. */
  accessibilityLabel?: string;
  style?: ViewStyle;
  /** 44 high instead of 56 (inline actions). */
  compact?: boolean;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  testID?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  accessibilityHint,
  accessibilityLabel,
  style,
  compact,
  icon,
  iconRight,
  testID,
}: Props) {
  const { colors, radii, spacing, shadows, touchTarget } = useTheme();
  const palette: Record<
    ButtonVariant,
    { bg: string; pressed: string; fg: string; border: string }
  > = {
    primary: {
      bg: colors.primary,
      pressed: colors.primaryPressed,
      fg: colors.textOnAccent,
      border: colors.primary,
    },
    navy: { bg: colors.ink, pressed: colors.ink, fg: colors.textOnAccent, border: colors.ink },
    secondary: {
      bg: colors.surface,
      pressed: colors.background,
      fg: colors.ink,
      border: colors.borderStrong,
    },
    danger: {
      bg: colors.dangerMuted,
      pressed: colors.dangerMuted,
      fg: colors.danger,
      border: colors.danger,
    },
    ghost: {
      bg: 'transparent',
      pressed: colors.primarySoft,
      fg: colors.primary,
      border: 'transparent',
    },
    dev: {
      bg: colors.warningMuted,
      pressed: colors.warningMuted,
      fg: colors.warning,
      border: colors.warning,
    },
  };
  const p = palette[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: compact ? touchTarget : 56,
          backgroundColor: pressed ? p.pressed : p.bg,
          borderColor: p.border,
          borderWidth:
            variant === 'danger' ? 2 : variant === 'secondary' || variant === 'dev' ? 1.5 : 0,
          borderStyle: variant === 'dev' ? 'dashed' : 'solid',
          borderRadius: radii.md,
          paddingHorizontal: compact ? spacing.lg : spacing.xl,
          opacity: inactive ? 0.5 : 1,
        },
        variant === 'primary' && !inactive ? shadows.primary : null,
        style,
      ]}
    >
      <View style={[styles.row, { gap: spacing.sm }]}>
        {loading ? <ActivityIndicator color={p.fg} /> : null}
        {icon && !loading ? <Icon icon={icon} tint={p.fg} size={compact ? 18 : 20} /> : null}
        <AppText
          variant="button"
          style={{ color: p.fg, textAlign: 'center', fontSize: compact ? 15 : 16 }}
        >
          {title}
        </AppText>
        {iconRight ? <Icon icon={iconRight} tint={p.fg} size={compact ? 18 : 20} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { justifyContent: 'center', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexShrink: 1 },
});
