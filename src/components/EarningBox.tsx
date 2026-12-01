import { View, type ViewStyle } from 'react-native';

import { formatPaise } from '@/lib/money';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

/** Green "You earn ₹960" box. The amount is the backend's net earning, never computed here. */
export function EarningBox({
  netPaise,
  label = 'You earn',
  style,
}: {
  netPaise: number;
  label?: string;
  style?: ViewStyle;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`${label} ${formatPaise(netPaise)}`}
      style={[
        {
          backgroundColor: colors.successMuted,
          borderRadius: radii.md,
          paddingVertical: spacing.sm + 2,
          paddingHorizontal: spacing.md + 2,
          alignItems: 'flex-end',
          alignSelf: 'flex-start',
        },
        style,
      ]}
    >
      <AppText variant="small" color="success" style={{ fontWeight: '700' }}>
        {label}
      </AppText>
      <AppText style={{ fontSize: 24, lineHeight: 30, fontWeight: '800' }}>
        {formatPaise(netPaise)}
      </AppText>
    </View>
  );
}
