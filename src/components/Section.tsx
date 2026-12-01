import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

export function Section({
  title,
  children,
  right,
}: {
  title: string;
  children: ReactNode;
  /** Optional element next to the title (count badge, link). */
  right?: ReactNode;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
        {right}
      </View>
      {children}
    </View>
  );
}

/** "Label ............ value" line inside a card. */
export function Row({ label, value }: { label: string; value: ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: 28,
      }}
    >
      <AppText color="textMuted">{label}</AppText>
      {typeof value === 'string' ? (
        <AppText variant="strong" style={{ flexShrink: 1, textAlign: 'right' }}>
          {value}
        </AppText>
      ) : (
        value
      )}
    </View>
  );
}

/** Small coral count badge next to a section title. */
export function CountBadge({ count }: { count: number }) {
  const { colors, radii } = useTheme();
  return (
    <View
      accessibilityLabel={`${count}`}
      style={{
        minWidth: 26,
        height: 26,
        paddingHorizontal: 7,
        borderRadius: radii.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText variant="small" style={{ color: colors.textOnAccent, fontWeight: '800' }}>
        {count}
      </AppText>
    </View>
  );
}
