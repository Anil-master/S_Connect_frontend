import { Pressable, View, type ViewStyle } from 'react-native';

import type { StatusTone } from '@/lib/bookingStatus';
import { useTheme, type Colors } from '@/theme/theme';

import { AppText } from './AppText';
import { Icon, type LucideIcon } from './Icon';

export function toneColors(colors: Colors, tone: StatusTone): { bg: string; fg: string } {
  const map: Record<StatusTone, { bg: string; fg: string }> = {
    neutral: { bg: colors.surface, fg: colors.textSecondary },
    info: { bg: colors.infoMuted, fg: colors.info },
    warning: { bg: colors.warningMuted, fg: colors.warning },
    success: { bg: colors.successMuted, fg: colors.success },
    danger: { bg: colors.dangerMuted, fg: colors.danger },
    accent: { bg: colors.primarySoft, fg: colors.primary },
  };
  return map[tone];
}

/** Static pill (activity, language, trust signal). `soft` = coral-tinted trust chip. */
export function Tag({
  label,
  tone = 'neutral',
  icon,
  style,
}: {
  label: string;
  tone?: StatusTone;
  icon?: LucideIcon;
  style?: ViewStyle;
}) {
  const { colors, radii, spacing } = useTheme();
  const c = toneColors(colors, tone);
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs + 2,
          backgroundColor: c.bg,
          borderRadius: radii.pill,
          paddingHorizontal: spacing.md + 2,
          paddingVertical: spacing.xs + 3,
          alignSelf: 'flex-start',
          borderWidth: tone === 'neutral' ? 1 : 0,
          borderColor: colors.borderStrong,
        },
        style,
      ]}
    >
      {icon ? (
        <Icon icon={icon} size={15} tint={tone === 'accent' ? colors.primary : c.fg} />
      ) : null}
      <AppText
        variant="small"
        style={{ color: tone === 'accent' ? colors.ink : c.fg, fontWeight: '700' }}
      >
        {label}
      </AppText>
    </View>
  );
}

/** Selectable chip (filters, dates, times): navy when selected, white with a border otherwise. */
export function SelectChip({
  label,
  selected,
  onPress,
  disabled,
  icon,
  accessibilityLabel,
}: {
  label?: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  icon?: LucideIcon;
  accessibilityLabel?: string;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !!disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={{
        minHeight: 44,
        minWidth: 44,
        flexDirection: 'row',
        gap: spacing.xs + 2,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: label ? spacing.lg + 2 : spacing.md,
        borderRadius: radii.pill,
        borderWidth: 1.5,
        borderColor: selected ? colors.ink : colors.borderStrong,
        backgroundColor: selected ? colors.ink : colors.surface,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {icon ? (
        <Icon icon={icon} size={18} tint={selected ? colors.textOnAccent : colors.ink} />
      ) : null}
      {label ? (
        <AppText
          variant="strong"
          style={{ color: selected ? colors.textOnAccent : colors.ink, fontWeight: '700' }}
        >
          {label}
        </AppText>
      ) : null}
    </Pressable>
  );
}

/** Soft coral pill for a time window ("4 – 8 pm"); filled coral when selected. */
export function SlotChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: spacing.lg + 2,
        borderRadius: radii.md,
        backgroundColor: selected ? colors.primary : colors.primarySoft,
      }}
    >
      <AppText
        variant="strong"
        style={{ color: selected ? colors.textOnAccent : colors.primaryPressed, fontWeight: '700' }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}
