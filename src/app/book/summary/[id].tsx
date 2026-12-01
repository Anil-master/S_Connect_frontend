import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useBooking } from '@/api/hooks';
import { AppText } from '@/components/AppText';
import { BookingDetails } from '@/components/BookingDetails';
import { Button } from '@/components/Button';
import { CategoryIcon } from '@/components/CategoryIcon';
import { Countdown } from '@/components/Countdown';
import { Screen } from '@/components/Screen';
import { StatusChip } from '@/components/StatusChip';
import { useTheme } from '@/theme/theme';

/** Shown right after POST /bookings; the booking (and its price) comes from that response. */
export default function RequestSummary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useTheme();
  const booking = useBooking(id);
  if (!booking.data) {
    return <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xxl }} />;
  }
  const b = booking.data;
  return (
    <Screen
      footer={
        <>
          <Button
            title="View booking"
            onPress={() => router.replace({ pathname: '/bookings/[id]', params: { id: b.id } })}
          />
          <Button
            title="Back to Discover"
            variant="secondary"
            onPress={() => router.replace('/discover')}
          />
        </>
      }
    >
      <View style={{ gap: spacing.md }}>
        <CategoryIcon slug={b.category} size={64} />
        <AppText variant="display" accessibilityRole="header">
          Request sent
        </AppText>
        <StatusChip status={b.status} />
        <Countdown label="Companion replies within" deadline={b.response_deadline} />
      </View>
      <BookingDetails b={b} />
      <AppText color="textSecondary">
        You will pay only after the companion accepts. Until then you can cancel for free.
      </AppText>
    </Screen>
  );
}
