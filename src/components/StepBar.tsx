import { View } from 'react-native';

import type { TimelineStep } from '@/lib/bookingStatus';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

const SHORT: Record<string, string> = {
  REQUESTED: 'Requested',
  ACCEPTED_AWAITING_PAYMENT: 'Accepted',
  CONFIRMED: 'Paid',
  IN_PROGRESS: 'Meet',
  COMPLETED: 'Done',
};

type Segment = { key: string; label: string; state: 'done' | 'next' | 'todo' | 'stopped' };

/**
 * Turns the lifecycle from `bookingTimeline()` into bar segments: every step the booking has
 * reached is green, the step it is waiting for is coral, the rest are blank. An off-path outcome
 * (cancelled, review...) is a red final segment.
 */
export function toSegments(steps: readonly TimelineStep[]): Segment[] {
  const stopped = steps.some((s) => s.state === 'stopped');
  let nextMarked = false;
  return steps.map((s) => {
    const label = s.state === 'stopped' ? s.label : (SHORT[s.key] ?? s.label);
    if (s.state === 'stopped') return { key: s.key, label, state: 'stopped' };
    if (s.state === 'done' || s.state === 'current') return { key: s.key, label, state: 'done' };
    if (!nextMarked && !stopped) {
      nextMarked = true;
      return { key: s.key, label, state: 'next' };
    }
    return { key: s.key, label, state: 'todo' };
  });
}

/** Horizontal 5-step progress bar with short labels (Requested · Accepted · Paid · Meet · Done). */
export function StepBar({ steps }: { steps: readonly TimelineStep[] }) {
  const { colors, radii, spacing, shadows } = useTheme();
  const segments = toSegments(steps);
  const current = segments.find((s) => s.state === 'next' || s.state === 'stopped');
  const color = (s: Segment['state']) =>
    s === 'done'
      ? colors.success
      : s === 'next'
        ? colors.primary
        : s === 'stopped'
          ? colors.danger
          : colors.border;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`Booking progress. ${segments
        .filter((s) => s.state === 'done')
        .map((s) => s.label)
        .join(', ')} done.${current ? ` Now: ${current.label}.` : ''}`}
      style={[
        {
          flexDirection: 'row',
          gap: spacing.xs + 2,
          backgroundColor: colors.surface,
          borderRadius: radii.md + 2,
          paddingVertical: spacing.lg,
          paddingHorizontal: spacing.md,
        },
        shadows.card,
      ]}
    >
      {segments.map((s) => (
        <View key={s.key} style={{ flex: 1, gap: spacing.sm, alignItems: 'center' }}>
          <View
            style={{
              height: 6,
              alignSelf: 'stretch',
              borderRadius: radii.pill,
              backgroundColor: color(s.state),
            }}
          />
          <AppText
            variant="label"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{
              fontSize: 11,
              letterSpacing: -0.1,
              fontWeight: s.state === 'next' || s.state === 'stopped' ? '800' : '600',
              color:
                s.state === 'todo'
                  ? colors.textMuted
                  : s.state === 'stopped'
                    ? colors.danger
                    : colors.ink,
            }}
          >
            {s.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}
