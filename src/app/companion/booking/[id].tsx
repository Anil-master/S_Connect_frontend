import { router, useLocalSearchParams } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import {
  useCompanionBooking,
  useCompanionBookingAction,
  type CompanionMutation,
} from '@/api/companionHooks';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { BookingHeading, BookingTopBar, InfoTile, startsLine } from '@/components/BookingParts';
import { Card } from '@/components/Card';
import { CompanionActionBar } from '@/components/CompanionActionBar';
import { CustomerLine, EarningRows } from '@/components/CompanionBookingCard';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Countdown } from '@/components/Countdown';
import { EmptyState } from '@/components/EmptyState';
import { IncExc } from '@/components/ListingCard';
import { SafetyButton } from '@/components/SafetyButton';
import { Screen } from '@/components/Screen';
import { Row } from '@/components/Section';
import { StatusPill } from '@/components/StatusPill';
import { StepBar } from '@/components/StepBar';
import { toast } from '@/components/Toast';
import { activityLabel, bookingTimeline } from '@/lib/bookingStatus';
import {
  companionActions,
  COMPANION_STATUS_HELP,
  COMPANION_STATUS_LABEL,
  COMPANION_STATUS_TONE,
  companionDeadline,
  upcomingWindows,
  type CompanionAction,
} from '@/lib/companionBooking';
import { formatDuration, formatIstDateTime, formatIstRange } from '@/lib/time';
import { useNow } from '@/lib/useNow';
import { useTheme } from '@/theme/theme';

type Dialog = Exclude<CompanionAction, 'accept' | 'enterStartCode'>;

/** A booking as the companion sees it: customer, earning, status timeline and actions. */
export default function CompanionBookingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useTheme();
  const booking = useCompanionBooking(id);
  const action = useCompanionBookingAction(id);
  const now = useNow();
  const [dialog, setDialog] = useState<Dialog | null>(null);

  if (booking.isPending) {
    return <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xxl * 2 }} />;
  }
  if (!booking.data) {
    return (
      <Screen edges={['top', 'bottom']}>
        <BookingTopBar fallback="/companion/requests" />
        <EmptyState title="Booking not found" message="It may belong to another account." />
      </Screen>
    );
  }
  const b = booking.data;
  const deadline = companionDeadline(b);
  const windows = upcomingWindows(b, now);

  /** Returns false when the backend refused (its message is shown as a toast). */
  const run = async (m: CompanionMutation, success: string): Promise<boolean> => {
    try {
      await action.mutateAsync(m);
      setDialog(null);
      toast.success(success);
      return true;
    } catch {
      return false;
    }
  };

  const onAction = (a: CompanionAction) => {
    if (a === 'accept') {
      void run({ kind: 'accept' }, 'Accepted. The customer has been asked to pay.');
    } else if (a === 'enterStartCode') {
      router.push({ pathname: '/companion/check-in/[id]', params: { id: b.id } });
    } else {
      setDialog(a);
    }
  };
  const busy: CompanionAction | null =
    action.isPending && action.variables?.kind === 'accept' ? 'accept' : null;

  // The SOS stop stays pinned to the bottom of the screen for every active booking.
  const showSafety = companionActions(b, now).includes('endEarlyForSafety');

  return (
    <Screen
      edges={['top', 'bottom']}
      refreshing={booking.isRefetching}
      onRefresh={() => void booking.refetch()}
      footer={
        showSafety ? (
          <SafetyButton
            testID="action-endEarlyForSafety"
            disabled={!!busy}
            onPress={() => onAction('endEarlyForSafety')}
          />
        ) : undefined
      }
    >
      <BookingTopBar
        fallback="/companion/requests"
        right={
          <StatusPill
            label={COMPANION_STATUS_LABEL[b.status]}
            tone={COMPANION_STATUS_TONE[b.status]}
          />
        }
      />
      <BookingHeading
        title={`${b.listing_title || activityLabel(b.category)} with ${b.customer.display_name}`}
        subtitle={startsLine(b.start_at, now)}
      />
      <View style={{ gap: spacing.sm }}>
        <AppText color="textSecondary">{COMPANION_STATUS_HELP[b.status]}</AppText>
        {deadline ? <Countdown label={deadline.label} deadline={deadline.at} /> : null}
      </View>

      {windows.checkInOpensAt ? (
        <Banner tone="info" title="Start code">
          {`You can enter the customer's start code from ${formatIstDateTime(windows.checkInOpensAt)} IST, 15 minutes before the start.`}
        </Banner>
      ) : null}

      <CompanionActionBar booking={b} now={now} onAction={onAction} busy={busy} hideSafety />

      {b.status === 'CONFIRMED' && windows.noShowOpensAt && !windows.checkInOpensAt ? (
        <AppText variant="caption" color="textMuted">
          If the customer does not arrive, you can report a no-show from{' '}
          {formatIstDateTime(windows.noShowOpensAt)} IST.
        </AppText>
      ) : null}

      <StepBar steps={bookingTimeline(b)} />

      <Card>
        <CustomerLine b={b} />
        {b.note ? (
          <AppText color="textMuted" style={{ fontStyle: 'italic' }}>
            “{b.note}”
          </AppText>
        ) : null}
      </Card>

      <InfoTile icon={MapPin} title={b.meeting_point.label} detail="Public meeting place" />

      <Card>
        <EarningRows b={b} />
      </Card>

      <Card>
        <AppText variant="subheading">Details</AppText>
        <Row label="Activity" value={activityLabel(b.category)} />
        <Row label="When (IST)" value={formatIstRange(b.start_at, b.end_at)} />
        <Row label="Duration" value={formatDuration(b.duration_minutes)} />
        <IncExc inclusions={b.inclusions} exclusions={b.exclusions} />
      </Card>

      {b.auto_complete_at ? (
        <AppText variant="caption" color="textMuted">
          If nobody confirms or raises an issue, this booking completes automatically on{' '}
          {formatIstDateTime(b.auto_complete_at)}.
        </AppText>
      ) : null}

      <ConfirmSheet
        visible={dialog === 'decline'}
        title="Decline this request?"
        confirmLabel="Decline request"
        loading={action.isPending}
        reason={{ label: 'Reason for the customer', required: false, max: 500 }}
        onClose={() => setDialog(null)}
        onConfirm={(reason) => run({ kind: 'decline', reason }, 'Request declined')}
      >
        The customer is not charged. A short reason helps them pick another time.
      </ConfirmSheet>

      <ConfirmSheet
        visible={dialog === 'markComplete'}
        title="Confirm the meetup is complete?"
        confirmLabel="Yes, it is complete"
        loading={action.isPending}
        onClose={() => setDialog(null)}
        onConfirm={() => run({ kind: 'complete' }, 'Thanks for confirming')}
      >
        The booking completes when you and the customer both confirm, or automatically later if
        nobody raises an issue. Your payout is created when it completes.
      </ConfirmSheet>

      <ConfirmSheet
        visible={dialog === 'endEarlyForSafety'}
        title="End this booking for safety?"
        confirmLabel="End now"
        danger
        loading={action.isPending}
        reason={{ label: 'What happened', required: false, max: 500 }}
        onClose={() => setDialog(null)}
        onConfirm={(reason) =>
          run({ kind: 'endEarly', reason }, 'Booking ended. Our safety team will contact you.')
        }
      >
        <View style={{ gap: spacing.sm }}>
          <AppText color="textMuted">
            The booking stops now with no penalty for you, and our safety team reviews it.
          </AppText>
          <Banner tone="danger" title="In immediate danger?">
            Call 112 (India emergency) first. Move to a busy public place.
          </Banner>
        </View>
      </ConfirmSheet>

      <ConfirmSheet
        visible={dialog === 'reportNoShow'}
        title="Report a no-show?"
        confirmLabel="Report no-show"
        loading={action.isPending}
        reason={{ label: 'Details', required: false, max: 500 }}
        onClose={() => setDialog(null)}
        onConfirm={(reason) =>
          run({ kind: 'noShow', reason }, 'No-show reported. Our team will review it.')
        }
      >
        Use this if the customer did not arrive. Our team reviews every report and decides the
        outcome.
      </ConfirmSheet>

      <ConfirmSheet
        visible={dialog === 'raiseIssue'}
        title="Raise an issue"
        confirmLabel="Send to support"
        loading={action.isPending}
        reason={{ label: 'What went wrong', required: true, min: 3, max: 1000 }}
        onClose={() => setDialog(null)}
        onConfirm={(reason) =>
          run({ kind: 'dispute', reason: reason ?? '' }, 'Issue raised. Our team will be in touch.')
        }
      >
        Our team reviews the booking. Your payout waits for their decision.
      </ConfirmSheet>
    </Screen>
  );
}
