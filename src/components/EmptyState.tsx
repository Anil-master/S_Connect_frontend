import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { CategoryIcon } from './CategoryIcon';

export function EmptyState({
  title,
  message,
  action,
  illustration = 'city_tour',
}: {
  title: string;
  message?: string;
  action?: ReactNode;
  /** Activity slug whose drawing is shown above the title. */
  illustration?: string | null;
}) {
  const { colors, spacing } = useTheme();
  return (
    <View
      style={{
        alignItems: 'center',
        padding: spacing.xxl,
        gap: spacing.sm,
        backgroundColor: colors.background,
      }}
    >
      {illustration ? (
        <View style={{ marginBottom: spacing.sm }}>
          <CategoryIcon slug={illustration} size={72} />
        </View>
      ) : null}
      <AppText variant="title" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      {message ? (
        <AppText color="textMuted" style={{ textAlign: 'center' }}>
          {message}
        </AppText>
      ) : null}
      {action ? (
        <View style={{ marginTop: spacing.sm, alignSelf: 'stretch' }}>{action}</View>
      ) : null}
    </View>
  );
}
