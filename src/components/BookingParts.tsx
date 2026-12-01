import { router } from 'expo-router';
import { ChevronLeft, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { formatCountdown, formatIstDate, formatIstTime } from '@/lib/time';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

/** Round back button + status pill row at the top of a booking screen. */
export function BookingTopBar({ right, fallback }: { right?: ReactNode; fallback: string }) {
  const { colors, shadows } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace(fallback as '/bookings')
        }
        style={[
          {
            width: 52,
            height: 52,
            borderRadius: 26,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
          },
          shadows.card,
        ]}
      >
        <Icon icon={ChevronLeft} size={24} color="ink" strokeWidth={2.4} />
      </Pressable>
      {right}
    </View>
  );
}

/** "Starts in 2 days · Thu, 4 Dec at 4:00 pm" (or just the date once it has started). */
export function startsLine(startAt: string, now = Date.now()): string {
  const when = `${formatIstDate(startAt)} at ${formatIstTime(startAt)}`;
  const ms = Date.parse(startAt) - now;
  if (ms <= 0) return when;
  const days = Math.floor(ms / 86_400_000);
  const rel =
    days >= 2 ? `${days} days` : days === 1 ? '1 day' : (formatCountdown(startAt, now) ?? '');
  return rel ? `Starts in ${rel} · ${when}` : when;
}

/** Title + Fraunces heading block for booking screens. */
export function BookingHeading({ title, subtitle }: { title: string; subtitle: string }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText
        variant="displaySm"
        accessibilityRole="header"
        style={{ fontSize: 30, lineHeight: 36 }}
      >
        {title}
      </AppText>
      <AppText color="textSecondary">{subtitle}</AppText>
    </View>
  );
}

/** Small white tile with a coral icon, a bold line and a muted line. */
export function InfoTile({
  icon,
  title,
  detail,
}: {
  icon: LucideIcon;
  title: string;
  detail?: string;
}) {
  const { colors, radii, spacing, shadows } = useTheme();
  return (
    <View
      style={[
        {
          flex: 1,
          backgroundColor: colors.surface,
          borderRadius: radii.card,
          padding: spacing.lg + 2,
          gap: spacing.sm,
        },
        shadows.card,
      ]}
    >
      <Icon icon={icon} size={22} color="primary" />
      <AppText variant="strong" style={{ fontWeight: '800', fontSize: 16 }}>
        {title}
      </AppText>
      {detail ? (
        <AppText variant="small" color="textMuted">
          {detail}
        </AppText>
      ) : null}
    </View>
  );
}
