import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, SectionList, RefreshControl, View } from 'react-native';

import { useMyBookings, type Booking } from '@/api/hooks';
import { useSignedInUser } from '@/auth/session';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CategoryIcon } from '@/components/CategoryIcon';
import { Countdown } from '@/components/Countdown';
import { EmptyState } from '@/components/EmptyState';
import { StatusChip } from '@/components/StatusChip';
import { activeDeadline, activityLabel, groupBookings, STATUS_LABEL } from '@/lib/bookingStatus';
import { formatPaise } from '@/lib/money';
import { formatIstRange } from '@/lib/time';
import { useTheme } from '@/theme/theme';

export default function BookingsTab() {
  const { colors, spacing } = useTheme();
  const { userId } = useSignedInUser();
  const bookings = useMyBookings(userId);
  const { refetch } = bookings;
  // Statuses change on the server (accept, expiry, check-in): refresh whenever the tab is shown.
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  const { upcoming, past } = groupBookings(bookings.data ?? []);
  const sections = [
    { title: 'Upcoming', data: upcoming },
    { title: 'Past', data: past },
  ].filter((s) => s.data.length > 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SectionList
        sections={sections}
        keyExtractor={(b) => b.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{
          padding: spacing.xl,
          paddingTop: spacing.sm,
          gap: spacing.md + 2,
          maxWidth: 720,
          width: '100%',
          alignSelf: 'center',
        }}
        renderSectionHeader={({ section }) => (
          <AppText variant="title" accessibilityRole="header" style={{ marginTop: spacing.md }}>
            {section.title}
          </AppText>
        )}
        renderItem={({ item }) => <BookingRow b={item} />}
        refreshControl={
          <RefreshControl
            refreshing={bookings.isRefetching}
            onRefresh={() => void bookings.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          bookings.isPending ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
          ) : (
            <EmptyState
              title="No bookings yet"
              message="Find a companion for an activity you enjoy."
              illustration="food_coffee"
              action={<Button title="Discover" onPress={() => router.navigate('/discover')} />}
            />
          )
        }
      />
    </View>
  );
}

function BookingRow({ b }: { b: Booking }) {
  const { colors, radii, spacing } = useTheme();
  const deadline = activeDeadline(b);
  return (
    <Card
      accessibilityLabel={`${b.listing_title}, ${STATUS_LABEL[b.status]}`}
      onPress={() => router.push({ pathname: '/bookings/[id]', params: { id: b.id } })}
      style={{ gap: spacing.md }}
    >
      <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: radii.md,
            backgroundColor: colors.background,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CategoryIcon slug={b.category} size={40} />
        </View>
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText variant="subheading" numberOfLines={2}>
            {b.listing_title || activityLabel(b.category)}
          </AppText>
          <AppText variant="small" color="textSecondary">
            {formatIstRange(b.start_at, b.end_at)}
          </AppText>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <StatusChip status={b.status} />
        <AppText style={{ fontSize: 18, fontWeight: '800' }}>{formatPaise(b.amount_paise)}</AppText>
      </View>
      {deadline ? <Countdown label={deadline.label} deadline={deadline.at} /> : null}
    </Card>
  );
}
