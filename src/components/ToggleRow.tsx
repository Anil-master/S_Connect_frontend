import { Switch, View } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

/** Label + optional help text + a switch. */
export function ToggleRow({
  label,
  help,
  value,
  onChange,
  disabled,
}: {
  label: string;
  help?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52 }}>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AppText variant="strong">{label}</AppText>
        {help ? (
          <AppText variant="caption" color="textMuted">
            {help}
          </AppText>
        ) : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: colors.success, false: colors.borderStrong }}
        thumbColor={colors.surface}
        {...{ activeThumbColor: colors.surface }}
      />
    </View>
  );
}
