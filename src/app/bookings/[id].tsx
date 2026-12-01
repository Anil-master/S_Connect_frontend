import { useLocalSearchParams } from 'expo-router';
import { CreditCard, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { ApiError } from '@/api/errors';
import {
  useBooking,
  useBookingMutation,
  useCreateOrder,
  useStartCode,
  type BookingMutation,
} from '@/api/hooks';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { BookingActionBar } from '@/components/BookingActionBar';
import { BookingDetails } from '@/components/BookingDetails';
import { BookingHeading, BookingTopBar, InfoTile, startsLine } from '@/components/BookingParts';
import { CodeTicket } from '@/components/CodeTicket';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Countdown } from '@/components/Countdown';
import { EmptyState } from '@/components/EmptyState';
import { SafetyButton } from '@/components/SafetyButton';
import { Screen } from '@/components/Screen';
import { StatusChip } from '@/components/StatusChip';
import { StepBar } from '@/components/StepBar';
import { toast } from '@/components/Toast';
import {
  activeDeadline,
  bookingActions,
  bookingTimeline,
  CANCELLATION_POLICY_TEXT,
  STATUS_HELP,
  type BookingAction,
  type BookingStatus,
} from '@/lib/bookingStatus';
import { SHOW_DEV_TOOLS } from '@/lib/config';
import { formatPaise } from '@/lib/money';
import { formatIstDateTime } from '@/lib/time';
import { useTheme } from '@/theme/theme';

type Dialog = Exclude<BookingAction, 'showStartCode' | 'devSimulatePayment'>;

export default function BookingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useTheme();
  const booking = useBooking(id);
  const mutate = useBookingMutation(id);
  const createOrder = useCreateOrder(id);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [wantCode, setWantCode] = useState(false);
  const [confirmedByMe, setConfirmedByMe] = useState(false);
  const startCode = useStartCode(id, wantCode && booking.data?.status === 'CONFIRMED');

  if (booking.isPending) {
    return <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xxl * 2 }} />;
  }
  if (!booking.data) {
    return (
      <Screen edges={['top', 'bottom']}>
        <BookingTopBar fallback="/bookings" />
        <EmptyState title="Booking not found" />
      </Screen>
    );
  }
  const b = booking.data;
  const deadline = activeDeadline(b);

  /** Returns false when the backend refused (its message is already shown as a toast). */
  const run = async (m: BookingMutation, success: string): Promise<boolean> => {
    try {
      await mutate.mutateAsync(m);
      setDialog(null);
      toast.success(success);
      return true;
    } catch {
      return false; // keep the dialog open so the user can read the toast and retry
    }
  };

  const onPay = async () => {
    const order = await createOrder.mutateAsync().catch(() => null);
    if (!order) return;
    toast.info(
      `Order for ${formatPaise(order.amount_paise)} is ready. Card/UPI checkout (Razorpay) arrives with the Expo dev build.`,
    );
  };

  const onAction = (a: BookingAction) => {
    switch (a) {
      case 'pay':
        void onPay();
        return;
      case 'devSimulatePayment':
        void run({ kind: 'devSimulatePayment' }, 'Dev: payment simulated');
        return;
      case 'showStartCode':
        setWantCode((w) => !w);
        return;
      default:
        setDialog(a);
    }
  };
  const busy: BookingAction | null = createOrder.isPending
    ? 'pay'
    : mutate.isPending && mutate.variables?.kind === 'devSimulatePayment'
      ? 'devSimulatePayment'
      : null;

  // The SOS stop stays pinned to the bottom of the screen for every active booking.
  const showSafety = bookingActions(b.status, { devTools: SHOW_DEV_TOOLS }).includes(
    'endEarlyForSafety',
  );

  return (
    <Screen
      edges={['top', 'bottom']}
      refreshing={booking.isRefetching}
      onRefresh={() => {
        void booking.refetch();
        if (wantCode) void startCode.refetch();
      }}
      footer={
        showSafety ? <SafetyButton onPress={() => onAction('endEarlyForSafety')} /> : undefined
      }
    >
      <BookingTopBar fallback="/bookings" right={<StatusChip status={b.status} />} />
      <BookingHeading title={b.listing_title} subtitle={startsLine(b.start_at)} />

      <View style={{ gap: spacing.sm }}>
        <AppText color="textSecondary">{STATUS_HELP[b.status]}</AppText>
        {deadline ? <Countdown label={deadline.label} deadline={deadline.at} /> : null}
      </View>

      {wantCode && b.status === 'CONFIRMED' ? <StartCodePanel q={startCode} /> : null}

      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <InfoTile icon={MapPin} title={b.meeting_point.label} detail="Public place" />
        <InfoTile icon={CreditCard} {...paymentTile(b.status, formatPaise(b.amount_paise))} />
      </View>

      <StepBar steps={bookingTimeline(b)} />

      <BookingActionBar
        booking={b}
        devTools={SHOW_DEV_TOOLS}
        onAction={onAction}
        busy={busy}
        startCodeVisible={wantCode}
        completionConfirmed={confirmedByMe}
        hideSafety
      />

      <BookingDetails b={b} />

      {b.auto_complete_at ? (
        <AppText variant="caption" color="textMuted">
          If nobody confirms or raises an issue, this booking completes automatically on{' '}
          {formatIstDateTime(b.auto_complete_at)}.
        </AppText>
      ) : null}

      <ConfirmSheet
        visible={dialog === 'markComplete'}
        title="Confirm the meetup is complete?"
        confirmLabel="Yes, it is complete"
        loading={mutate.isPending}
        onClose={() => setDialog(null)}
        onConfirm={async () => {
          if (await run({ kind: 'complete' }, 'Thanks for confirming')) setConfirmedByMe(true);
        }}
      >
        The booking completes when both of you confirm. If something went wrong, raise an issue
        instead.
      </ConfirmSheet>

      <ConfirmSheet
        visible={dialog === 'endEarlyForSafety'}
        title="End this booking for safety?"
        confirmLabel="End now"
        danger
        loading={mutate.isPending}
        reason={{ label: 'What happened', required: false, max: 500 }}
        onClose={() => setDialog(null)}
        onConfirm={(reason) =>
          run({ kind: 'endEarly', reason }, 'Booking ended. Our safety team will contact you.')
        }
      >
        <View style={{ gap: spacing.sm }}>
          <AppText color="textMuted">
            The booking stops now with no cancellation penalty, and our safety team reviews it.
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
        loading={mutate.isPending}
        reason={{ label: 'Details', required: false, max: 500 }}
        onClose={() => setDialog(null)}
        onConfirm={(reason) =>
          run({ kind: 'noShow', reason }, 'No-show reported. Our team will review it.')
        }
      >
        Reporting opens 20 minutes after the start time. Our team reviews every report and decides
        on any refund.
      </ConfirmSheet>

      <ConfirmSheet
        visible={dialog === 'raiseIssue'}
        title="Raise an issue"
        confirmLabel="Send to support"
        loading={mutate.isPending}
        reason={{ label: 'What went wrong', required: true, min: 3, max: 1000 }}
        onClose={() => setDialog(null)}
        onConfirm={(reason) =>
          run({ kind: 'dispute', reason: reason ?? '' }, 'Issue raised. Our team will be in touch.')
        }
      >
        Payment to the companion is held until our team has reviewed the issue.
      </ConfirmSheet>

      <ConfirmSheet
        visible={dialog === 'cancel'}
        title="Cancel this booking?"
        confirmLabel="Cancel booking"
        danger
        loading={mutate.isPending}
        reason={{ label: 'Reason', required: false, max: 500 }}
        onClose={() => setDialog(null)}
        onConfirm={(reason) => run({ kind: 'cancel', reason }, 'Booking cancelled')}
      >
        <View style={{ gap: spacing.sm }}>
          {b.status === 'CONFIRMED' ? (
            <>
              <AppText variant="strong">Refund rules (you have paid)</AppText>
              <AppText color="textMuted">{CANCELLATION_POLICY_TEXT}</AppText>
              <AppText variant="caption" color="textMuted">
                Starts {formatIstDateTime(b.start_at)} IST. The exact refund is calculated by our
                server when you cancel.
              </AppText>
            </>
          ) : (
            <AppText color="textMuted">You have not paid yet, so nothing is charged.</AppText>
          )}
        </View>
      </ConfirmSheet>
    </Screen>
  );
}

function StartCodePanel({ q }: { q: ReturnType<typeof useStartCode> }) {
  const { colors } = useTheme();
  if (q.isPending) return <ActivityIndicator color={colors.primary} />;
  if (q.error) {
    const e = q.error;
    const from =
      e instanceof ApiError && typeof e.details.available_from === 'string'
        ? ` It opens at ${formatIstDateTime(e.details.available_from)} IST.`
        : '';
    return (
      <Banner tone="info" title="Start code not available yet">
        {`${e.message.replace(/\.$/, '')}.${from}`}
      </Banner>
    );
  }
  if (!q.data) return null;
  return (
    <CodeTicket
      code={q.data.code}
      note={
        q.data.warning ??
        'Show it to your companion in person when you meet. Never share it in chat.'
      }
    />
  );
}

/** Payment tile wording for the booking's status; the amount is the backend's. */
function paymentTile(status: BookingStatus, amount: string): { title: string; detail: string } {
  switch (status) {
    case 'REQUESTED':
      return { title: `${amount} total`, detail: 'Pay only after they accept' };
    case 'ACCEPTED_AWAITING_PAYMENT':
      return { title: `${amount} to pay`, detail: 'Full refund 24+ hrs before' };
    case 'CONFIRMED':
      return { title: `${amount} paid`, detail: 'Full refund 24+ hrs before' };
    case 'IN_PROGRESS':
      return { title: `${amount} paid`, detail: 'Paid in app' };
    default:
      return { title: amount, detail: 'Total for this booking' };
  }
}
