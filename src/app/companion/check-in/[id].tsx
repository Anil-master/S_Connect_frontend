import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useCompanionBooking, useCompanionBookingAction } from '@/api/companionHooks';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { OtpInput } from '@/components/OtpInput';
import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import {
  checkInErrorMessage,
  isCompleteStartCode,
  sanitizeStartCode,
  START_CODE_LENGTH,
} from '@/lib/companionBooking';
import { useTheme } from '@/theme/theme';

/** Big, focused screen to type the customer's 4-digit start code at the meeting place. */
export default function CheckIn() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useTheme();
  const booking = useCompanionBooking(id);
  const action = useCompanionBookingAction(id);
  const [code, setCode] = useState('');
  const [error, setError] = useState<ReturnType<typeof checkInErrorMessage> | null>(null);

  if (booking.isPending) {
    return <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxl }} />;
  }
  if (!booking.data) return <EmptyState title="Booking not found" />;
  const b = booking.data;
  const attemptsLeft = error?.attemptsLeft ?? b.check_in_attempts_left;
  const locked = error?.locked || attemptsLeft <= 0;

  const submit = async () => {
    setError(null);
    try {
      await action.mutateAsync({ kind: 'checkIn', code });
      toast.success('Checked in. Enjoy your meetup!');
      router.back();
    } catch (e) {
      setError(checkInErrorMessage(e));
      setCode('');
    }
  };

  if (b.status !== 'CONFIRMED') {
    return (
      <Screen>
        <EmptyState
          title={b.status === 'IN_PROGRESS' ? 'Already checked in' : 'Check-in is not available'}
          message="Go back to the booking for the current status."
          action={<Button title="Back to booking" onPress={() => router.back()} />}
        />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <Button
            title="Check in"
            disabled={!isCompleteStartCode(code) || locked}
            loading={action.isPending}
            onPress={submit}
            style={{ minHeight: 56 }}
          />
          <Button title="Cancel" variant="secondary" onPress={() => router.back()} />
        </>
      }
    >
      <View style={{ gap: spacing.sm, alignItems: 'center', marginTop: spacing.lg }}>
        <AppText variant="display" accessibilityRole="header" style={{ textAlign: 'center' }}>
          Enter start code
        </AppText>
        <AppText color="textMuted" style={{ textAlign: 'center' }}>
          Ask {b.customer.display_name} to open this booking on their phone and show you the{' '}
          {START_CODE_LENGTH}-digit start code.
        </AppText>
      </View>

      <OtpInput
        value={code}
        onChange={(t) => {
          setCode(sanitizeStartCode(t));
          if (error && !error.locked) setError(null);
        }}
        length={START_CODE_LENGTH}
        label="Start code"
        large
        autoFocus
        oneTimeCode={false}
        testID="start-code-input"
      />

      {error ? (
        <Banner tone="danger" title={error.locked ? 'Check-in locked' : 'Not checked in'}>
          {error.message}
        </Banner>
      ) : (
        <AppText color="textMuted" style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">
          {attemptsLeft === 1 ? '1 attempt left' : `${attemptsLeft} attempts left`}
        </AppText>
      )}

      {locked ? (
        <Banner tone="warning" title="Contact support">
          Too many wrong codes were entered. Support can help you check in.
        </Banner>
      ) : null}

      <Banner tone="info" title="Only in person">
        The customer shows this code only when you meet. Never accept it by chat or phone.
      </Banner>
    </Screen>
  );
}
