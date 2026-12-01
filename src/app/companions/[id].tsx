import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAvailability, useCompanion, useVerification, type Schemas } from '@/api/hooks';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { SlotChip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { IllustratedCover } from '@/components/IllustratedCover';
import { ListingCard } from '@/components/ListingCard';
import {
  DayPicker,
  ExperiencePicker,
  FloatingBack,
  ProfileIntro,
  SafetyStrip,
} from '@/components/ProfileParts';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { previewTotalPaise } from '@/lib/listings';
import { formatPaise } from '@/lib/money';
import { daysWithSlots, minDurationFor, startTimesOn } from '@/lib/slots';
import { formatDuration, formatIstDate, formatIstTime, istDayKey } from '@/lib/time';
import { useTheme } from '@/theme/theme';

type FreeSlot = Schemas['FreeSlot'];

/** "4 – 8 pm", "10 am – 1 pm", "11:30 am – 2 pm". */
function compactRange(start: string | Date, end: string | Date): string {
  const s = formatIstTime(start).replace(':00', '');
  const e = formatIstTime(end).replace(':00', '');
  const [sTime, sHalf] = s.split(' ');
  const [, eHalf] = e.split(' ');
  return sHalf === eHalf ? `${sTime} – ${e}` : `${s} – ${e}`;
}

export default function CompanionProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useCompanion(id);
  const slots = useAvailability(id, 7);
  const verification = useVerification();
  const verified = verification.data?.status === 'VERIFIED';

  const listings = useMemo(
    () => (profile.data?.listings ?? []).filter((l) => l.active !== false),
    [profile.data],
  );
  const [listingId, setListingId] = useState<string>();
  const [day, setDay] = useState<string>();
  const [slotStart, setSlotStart] = useState<string>();

  const listing = listings.find((l) => l.id === listingId) ?? listings[0];
  const free = slots.data ?? [];
  const dayOptions = listing ? daysWithSlots(free, listing) : [];
  const activeDay = day && dayOptions.includes(day) ? day : dayOptions[0];
  const starts = listing && activeDay ? startTimesOn(free, listing, activeDay) : [];
  // Free windows that day which hold at least one bookable start for this listing.
  const windows: { slot: FreeSlot; firstStart: Date }[] = [];
  for (const slot of free) {
    if (!activeDay || istDayKey(slot.start_at) !== activeDay) continue;
    const first = starts.find(
      (t) => Date.parse(slot.start_at) <= t.getTime() && t.getTime() < Date.parse(slot.end_at),
    );
    if (first) windows.push({ slot, firstStart: first });
  }
  const chosen = windows.find((w) => w.slot.start_at === slotStart);
  const duration = listing ? minDurationFor(listing) : 0;
  const total = listing && chosen ? previewTotalPaise(listing, duration) : null;

  if (profile.isPending) {
    return <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xxl * 2 }} />;
  }
  if (!profile.data) {
    return (
      <Screen edges={['top', 'bottom']}>
        <EmptyState title="Profile not available" message="It may have been paused or removed." />
        <Button title="Back" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }
  const p = profile.data;

  const request = () =>
    router.push({
      pathname: '/book/[companionId]',
      params: {
        companionId: p.companion_id,
        ...(listing ? { listingId: listing.id } : {}),
        ...(chosen && activeDay
          ? { day: activeDay, start: chosen.firstStart.toISOString(), duration: String(duration) }
          : {}),
      },
    });

  const footer = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
      <View style={{ flex: 1, gap: 1 }}>
        {total != null && chosen ? (
          <>
            <AppText style={{ fontSize: 24, lineHeight: 30, fontWeight: '800' }}>
              {formatPaise(total)}
              <AppText variant="small" color="textSecondary" style={{ fontWeight: '700' }}>
                {' '}
                total
              </AppText>
            </AppText>
            <AppText variant="small" color="textSecondary">
              {formatIstDate(chosen.firstStart)} · {formatDuration(duration)}
            </AppText>
            <AppText variant="small" color="success" style={{ fontWeight: '800' }}>
              No hidden fees
            </AppText>
          </>
        ) : (
          <>
            <AppText variant="strong" style={{ fontWeight: '800' }}>
              {listings.length ? 'Pick a time' : 'No experiences yet'}
            </AppText>
            <AppText variant="small" color="textSecondary">
              {listings.length ? 'See the total before you request' : 'Check back soon'}
            </AppText>
          </>
        )}
      </View>
      {verified ? (
        <Button
          title="Request booking"
          style={{ flex: 1.3 }}
          disabled={listings.length === 0}
          onPress={request}
        />
      ) : (
        <Button
          title="Verify to book"
          variant="navy"
          style={{ flex: 1.3 }}
          accessibilityHint="Requesting a booking is available after identity verification"
          onPress={() => router.push('/verification')}
        />
      )}
    </View>
  );

  return (
    <Screen
      edges={['bottom']}
      refreshing={profile.isRefetching || slots.isRefetching}
      onRefresh={() => {
        void profile.refetch();
        void slots.refetch();
      }}
      header={
        <IllustratedCover seed={p.companion_id} height={insets.top + 200}>
          <FloatingBack top={insets.top + spacing.md} />
        </IllustratedCover>
      }
      contentStyle={{ marginTop: -96, gap: spacing.xl }}
      footer={footer}
    >
      <ProfileIntro profile={p} />

      <Section title="Pick an experience">
        {listings.length === 0 ? (
          <AppText color="textMuted">No active experiences right now.</AppText>
        ) : (
          <ExperiencePicker
            listings={listings}
            selectedId={listing?.id}
            onSelect={(lid) => {
              setListingId(lid);
              setSlotStart(undefined);
            }}
          />
        )}
      </Section>

      <SafetyStrip />

      {listing ? (
        <Section title="When works for you?">
          {slots.isPending ? <ActivityIndicator color={colors.primary} /> : null}
          {!slots.isPending && dayOptions.length === 0 ? (
            <AppText color="textMuted">
              No free dates in the next 7 days for this experience.
            </AppText>
          ) : null}
          {dayOptions.length ? (
            <DayPicker
              days={dayOptions}
              selected={activeDay}
              onSelect={(d) => {
                setDay(d);
                setSlotStart(undefined);
              }}
            />
          ) : null}
          {windows.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 2 }}>
              {windows.map((w) => (
                <SlotChip
                  key={w.slot.start_at}
                  label={compactRange(w.slot.start_at, w.slot.end_at)}
                  selected={w.slot.start_at === slotStart}
                  onPress={() =>
                    setSlotStart(slotStart === w.slot.start_at ? undefined : w.slot.start_at)
                  }
                />
              ))}
            </View>
          ) : null}
          <AppText variant="small" color="textMuted">
            Times are in IST. You choose the exact start and length on the next step.
          </AppText>
        </Section>
      ) : null}

      {listing ? <ListingCard l={listing} /> : null}

      {!verified ? (
        <Banner tone="warning" title="Verify your identity to book">
          Every customer is ID-verified before meeting. It takes about 2 minutes.
        </Banner>
      ) : null}

      <Banner tone="accent" title="Strictly platonic">
        Meetups are for the listed activity only, in public places. Contact details are shared only
        through the app.
      </Banner>
    </Screen>
  );
}
