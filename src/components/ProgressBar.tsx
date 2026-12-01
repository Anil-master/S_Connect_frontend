import { View } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

/** Thin progress bar with a caption ("Step 2 of 7 · About you"). `value` is 0..1. */
export function ProgressBar({ value, caption }: { value: number; caption?: string }) {
  const { colors, radii, spacing } = useTheme();
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View
      style={{ gap: spacing.xs }}
      accessibilityRole="progressbar"
      accessibilityLabel={caption}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
    >
      <View
        style={{
          height: 6,
          borderRadius: radii.pill,
          backgroundColor: colors.surfaceMuted,
          overflow: 'hidden',
        }}
      >
        <View style={{ width: `${pct}%`, height: '100%', backgroundColor: colors.accent }} />
      </View>
      {caption ? (
        <AppText variant="caption" color="textMuted">
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}
