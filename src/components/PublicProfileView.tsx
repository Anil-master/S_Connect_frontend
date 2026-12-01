import { ActivityIndicator, View } from 'react-native';

import type { Schemas } from '@/api/hooks';
import { formatIstDayLabel, formatIstTime, istDayKey } from '@/lib/time';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Banner } from './Banner';
import { Card } from './Card';
import { ListingCard } from './ListingCard';
import { ExperiencePicker, ProfileIntro, SafetyStrip, type PublicProfile } from './ProfileParts';
import { Section } from './Section';

/**
 * A companion's public profile exactly as GET /companions/{id} returns it, read-only. Used for the
 * companion's own "view as customers see it" preview.
 */
export function PublicProfileView({
  profile: p,
  slots,
  slotsLoading,
}: {
  profile: PublicProfile;
  slots: Schemas['FreeSlot'][] | undefined;
  slotsLoading: boolean;
}) {
  const { colors, spacing } = useTheme();
  const listings = p.listings.filter((l) => l.active !== false);

  // Group free slots by IST day for display.
  const byDay = new Map<string, Schemas['FreeSlot'][]>();
  for (const s of slots ?? []) {
    const k = istDayKey(s.start_at);
    byDay.set(k, [...(byDay.get(k) ?? []), s]);
  }

  return (
    <>
      <ProfileIntro profile={p} />

      <Section title="Experiences">
        {listings.length === 0 ? (
          <AppText color="textMuted">No active listings right now.</AppText>
        ) : (
          <ExperiencePicker listings={listings} />
        )}
      </Section>
      {listings.map((l) => (
        <ListingCard key={l.id} l={l} />
      ))}

      <SafetyStrip />

      <Section title="Free in the next 7 days">
        <Card style={{ gap: spacing.md }}>
          {slotsLoading ? <ActivityIndicator color={colors.primary} /> : null}
          {slots && byDay.size === 0 ? (
            <AppText color="textMuted">No free times in the next week.</AppText>
          ) : null}
          {[...byDay.entries()].map(([day, list]) => (
            <View key={day} style={{ flexDirection: 'row', gap: spacing.md }}>
              <AppText variant="strong" style={{ width: 110 }}>
                {formatIstDayLabel(day)}
              </AppText>
              <AppText color="textSecondary" style={{ flex: 1 }}>
                {list
                  .map((s) => `${formatIstTime(s.start_at)} – ${formatIstTime(s.end_at)}`)
                  .join(', ')}
              </AppText>
            </View>
          ))}
          <AppText variant="small" color="textMuted">
            Times are in IST. Bookings start at least 3 hours from now.
          </AppText>
        </Card>
      </Section>

      <Section title="Location sharing">
        <AppText color="textSecondary">
          {p.location_required
            ? 'This companion asks both people to share live location during the meetup, for safety.'
            : 'Live location sharing is optional with this companion.'}
        </AppText>
      </Section>

      <Banner tone="accent" title="Strictly platonic">
        Meetups are for the listed activity only, in public places. Contact details are shared only
        through the app.
      </Banner>
    </>
  );
}
