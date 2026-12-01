import { View } from 'react-native';

import type { StatusTone } from '@/lib/bookingStatus';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { toneColors } from './Chip';

/** Rounded status pill with a leading dot ("● Confirmed"). */
export function StatusPill({ label, tone }: { label: string; tone: StatusTone }) {
  const { colors, radii, spacing } = useTheme();
  const c =
    tone === 'neutral' ? { bg: colors.border, fg: colors.textSecondary } : toneColors(colors, tone);
  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Status: ${label}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        alignSelf: 'flex-start',
        backgroundColor: c.bg,
        borderRadius: radii.pill,
        paddingHorizontal: spacing.md + 2,
        paddingVertical: spacing.xs + 3,
      }}
    >
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.fg }} />
      <AppText variant="strong" style={{ color: c.fg, fontWeight: '700' }}>
        {label}
      </AppText>
    </View>
  );
}
