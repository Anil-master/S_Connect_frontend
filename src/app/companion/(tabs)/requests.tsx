import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Switch, View } from 'react-native';

import {
  useApplication,
  useCompanionBookings,
  usePauseResume,
  usePayouts,
} from '@/api/companionHooks';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { CompanionBookingRow, RequestCard } from '@/components/CompanionBookingCard';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { EmptyState } from '@/components/EmptyState';
import { HeroHeader } from '@/components/HeroHeader';
import { CountBadge, Section } from '@/components/Section';
import { toast } from '@/components/Toast';
import { groupCompanionBookings } from '@/lib/companionBooking';
import { formatPaise } from '@/lib/money';
import { useTheme } from '@/theme/theme';

/** Tiny bar chart of the most recent payouts (decorative; the amount beside it is the figure). */
function MiniBars({ values }: { values: number[] }) {
  const { colors } = useTheme();
  if (values.length === 0) return null;
  const max = Math.max(...values, 1);
  return (
    <View aria-hidden style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 28 }}>
      {values.map((v, i) => (
        <View
          key={i}
          style={{
            width: 6,
            height: Math.max(5, Math.round((v / max) * 28)),
            borderRadius: 3,
            backgroundColor: i === values.length - 1 ? colors.saffron : colors.textMuted,
          }}
        />
      ))}
    </View>
  );
}

/** Incoming requests to answer, then upcoming confirmed bookings. */
export default function RequestsTab() {
  const { colors, radii, spacing } = useTheme();
  const bookings = useCompanionBookings();
  const app = useApplication();
  const payouts = usePayouts();
  const pauseResume = usePauseResume();
  const [confirmPause, setConfirmPause] = useState(false);
  const { refetch } = bookings;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  const { requests, upcoming } = groupCompanionBookings(bookings.data ?? []);
  const status = app.data?.approval_status;
  const paused = status === 'PAUSED';
  const canToggle = status === 'APPROVED' || status === 'PAUSED';
  const name = app.data?.content.display_name;
  const recent = (payouts.data?.items ?? [])
    .slice(0, 6)
    .map((p) => p.net_paise)
    .reverse();

  const onToggle = (on: boolean) => {
    if (on) {
      pauseResume.mutate('resume', { onSuccess: () => toast.success('You are visible again') });
    } else {
      setConfirmPause(true);
    }
  };

  const statBox = {
    flex: 1,
    backgroundColor: colors.inkRaised,
    borderRadius: radii.md + 2,
    padding: spacing.lg,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        refreshControl={
          <RefreshControl
            refreshing={bookings.isRefetching}
            onRefresh={() => {
              void refetch();
              void payouts.refetch();
              void app.refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <HeroHeader>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.md,
            }}
          >
            <AppText variant="eyebrow" style={{ color: colors.saffron }}>
              Companion mode
            </AppText>
            {canToggle ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  backgroundColor: colors.inkPill,
                  borderRadius: radii.pill,
                  paddingLeft: spacing.lg,
                  paddingRight: spacing.xs,
                  minHeight: 44,
                }}
              >
                <AppText variant="small" style={{ color: colors.textOnAccent, fontWeight: '700' }}>
                  {paused ? 'Paused' : 'Taking requests'}
                </AppText>
                <Switch
                  accessibilityLabel="Taking requests"
                  value={!paused}
                  disabled={pauseResume.isPending}
                  onValueChange={onToggle}
                  trackColor={{ true: colors.success, false: colors.textMuted }}
                  thumbColor={colors.surface}
                  {...{ activeThumbColor: colors.surface }}
                />
              </View>
            ) : null}
          </View>
          <AppText variant="display" accessibilityRole="header" style={{ color: colors.textOnInk }}>
            {name ? `Namaste, ${name}` : 'Namaste'}
          </AppText>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <View style={statBox}>
              <AppText variant="small" style={{ color: colors.textOnInk }}>
                To be paid
              </AppText>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md }}>
                <AppText
                  style={{ color: colors.saffron, fontSize: 22, lineHeight: 28, fontWeight: '800' }}
                >
                  {payouts.data ? formatPaise(payouts.data.unpaid_net_paise) : '–'}
                </AppText>
                <MiniBars values={recent} />
              </View>
            </View>
            <View style={statBox}>
              <AppText variant="small" style={{ color: colors.textOnInk }}>
                Upcoming
              </AppText>
              <AppText
                style={{
                  color: colors.textOnAccent,
                  fontSize: 22,
                  lineHeight: 28,
                  fontWeight: '800',
                }}
              >
                {bookings.data
                  ? `${upcoming.length} ${upcoming.length === 1 ? 'booking' : 'bookings'}`
                  : '–'}
              </AppText>
            </View>
          </View>
        </HeroHeader>

        <View
          style={{
            padding: spacing.xl,
            gap: spacing.xl,
            maxWidth: 720,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          {paused ? (
            <Banner tone="warning" title="You are paused">
              You are hidden from search and will not get new requests. Switch on Taking requests to
              be visible again.
            </Banner>
          ) : null}

          <Section
            title="New requests"
            right={requests.length ? <CountBadge count={requests.length} /> : null}
          >
            {requests.length === 0 && !bookings.isPending ? (
              <AppText color="textMuted">
                No new requests. Add availability in Calendar so customers can book you.
              </AppText>
            ) : null}
            {requests.map((b) => (
              <RequestCard key={b.id} b={b} />
            ))}
          </Section>

          <Section title="Upcoming">
            {upcoming.length === 0 && !bookings.isPending ? (
              <AppText color="textMuted">Nothing booked yet.</AppText>
            ) : null}
            {upcoming.map((b) => (
              <CompanionBookingRow key={b.id} b={b} />
            ))}
          </Section>

          {bookings.isPending ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
          ) : bookings.isError ? (
            <EmptyState title="Could not load your requests" message="Pull down to try again." />
          ) : null}
        </View>
      </ScrollView>

      <ConfirmSheet
        visible={confirmPause}
        title="Pause taking requests?"
        confirmLabel="Pause"
        loading={pauseResume.isPending}
        onClose={() => setConfirmPause(false)}
        onConfirm={() =>
          pauseResume.mutate('pause', {
            onSuccess: () => {
              setConfirmPause(false);
              toast.success('Paused');
            },
          })
        }
      >
        You will be hidden from search and get no new requests. Bookings you already have stay as
        they are.
      </ConfirmSheet>
    </View>
  );
}
