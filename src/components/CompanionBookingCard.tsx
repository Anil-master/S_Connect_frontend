import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useCompanionBookingAction, type CompanionBooking } from '@/api/companionHooks';
import { activityLabel } from '@/lib/bookingStatus';
import {
  COMPANION_STATUS_LABEL,
  COMPANION_STATUS_TONE,
  companionDeadline,
} from '@/lib/companionBooking';
import { formatPaise } from '@/lib/money';
import { formatIstRange } from '@/lib/time';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Card } from './Card';
import { ConfirmSheet } from './ConfirmSheet';
import { Countdown } from './Countdown';
import { EarningBox } from './EarningBox';
import { StatusPill } from './StatusPill';
import { toast } from './Toast';

function trustLine(c: CompanionBooking['customer']): string {
  const verified = c.verified ? 'Verified' : 'Not verified';
  const history =
    c.completed_bookings === 0
      ? 'First booking'
      : c.completed_bookings === 1
        ? '1 completed booking'
        : `${c.completed_bookings} completed bookings`;
  return `${verified} · ${history}`;
}

/** Who is asking: initials tile, name, verified state and completed bookings (from the backend). */
export function CustomerLine({ b, right }: { b: CompanionBooking; right?: ReactNode }) {
  const { spacing } = useTheme();
  const c = b.customer;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
      <Avatar name={c.display_name} seed={b.customer_id} size={52} />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AppText variant="title">{c.display_name}</AppText>
        <AppText variant="small" color={c.verified ? 'textMuted' : 'warning'}>
          {trustLine(c)}
        </AppText>
      </View>
      {right}
    </View>
  );
}

/** Earning box plus the price breakdown, exactly as the backend returned them. */
export function EarningRows({ b }: { b: CompanionBooking }) {
  const { spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AppText variant="strong">Price {formatPaise(b.amount_paise)}</AppText>
        <AppText variant="small" color="textMuted">
          {formatPaise(b.earning.gross_paise)} minus {formatPaise(b.earning.commission_paise)}{' '}
          platform commission.
        </AppText>
      </View>
      <EarningBox netPaise={b.earning.net_paise} />
    </View>
  );
}

/** What, when and where, beside the earning box. */
function RequestSummary({ b }: { b: CompanionBooking }) {
  const { spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AppText variant="subheading">{b.listing_title || activityLabel(b.category)}</AppText>
        <AppText color="textSecondary">{formatIstRange(b.start_at, b.end_at)}</AppText>
        <AppText color="textMuted" numberOfLines={1}>
          Near {b.meeting_point.label}
        </AppText>
      </View>
      <EarningBox netPaise={b.earning.net_paise} />
    </View>
  );
}

/** A new request with everything needed to decide, and Accept / Decline. */
export function RequestCard({ b }: { b: CompanionBooking }) {
  const { spacing } = useTheme();
  const action = useCompanionBookingAction(b.id);
  const [declining, setDeclining] = useState(false);
  const deadline = companionDeadline(b);
  const open = () => router.push({ pathname: '/companion/booking/[id]', params: { id: b.id } });

  return (
    <Card style={{ gap: spacing.lg }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${b.customer.display_name}, ${b.listing_title}. View details`}
        onPress={open}
        style={{ gap: spacing.lg }}
      >
        <CustomerLine
          b={b}
          right={deadline ? <Countdown pill label={deadline.label} deadline={deadline.at} /> : null}
        />
        <RequestSummary b={b} />
        {b.note ? (
          <AppText color="textMuted" style={{ fontStyle: 'italic' }}>
            “{b.note}”
          </AppText>
        ) : null}
      </Pressable>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <Button
          title="Decline"
          variant="secondary"
          style={{ flex: 1 }}
          disabled={action.isPending}
          onPress={() => setDeclining(true)}
        />
        <Button
          title="Accept"
          style={{ flex: 1.6 }}
          loading={action.isPending && action.variables?.kind === 'accept'}
          disabled={action.isPending}
          onPress={() =>
            action.mutate(
              { kind: 'accept' },
              { onSuccess: () => toast.success('Accepted. The customer has been asked to pay.') },
            )
          }
        />
      </View>
      <ConfirmSheet
        visible={declining}
        title="Decline this request?"
        confirmLabel="Decline request"
        loading={action.isPending}
        reason={{ label: 'Reason for the customer', required: false, max: 500 }}
        onClose={() => setDeclining(false)}
        onConfirm={(reason) =>
          action.mutate(
            { kind: 'decline', reason },
            {
              onSuccess: () => {
                setDeclining(false);
                toast.success('Request declined');
              },
            },
          )
        }
      >
        The customer is not charged. A short reason helps them pick another time.
      </ConfirmSheet>
    </Card>
  );
}

/** Compact card for accepted, confirmed and past bookings. */
export function CompanionBookingRow({ b }: { b: CompanionBooking }) {
  const { spacing } = useTheme();
  const deadline = companionDeadline(b);
  return (
    <Card
      onPress={() => router.push({ pathname: '/companion/booking/[id]', params: { id: b.id } })}
      accessibilityLabel={`${b.customer.display_name}, ${activityLabel(b.category)}, ${COMPANION_STATUS_LABEL[b.status]}`}
      style={{ gap: spacing.md }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Avatar name={b.customer.display_name} seed={b.customer_id} size={44} />
        <View style={{ flex: 1 }}>
          <AppText variant="subheading" numberOfLines={1}>
            {b.customer.display_name}
          </AppText>
          <AppText variant="small" color="textMuted" numberOfLines={1}>
            {b.listing_title || activityLabel(b.category)}
          </AppText>
        </View>
        <StatusPill
          label={COMPANION_STATUS_LABEL[b.status]}
          tone={COMPANION_STATUS_TONE[b.status]}
        />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md }}>
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <AppText color="textSecondary">{formatIstRange(b.start_at, b.end_at)}</AppText>
          <AppText color="textMuted" numberOfLines={1}>
            Near {b.meeting_point.label}
          </AppText>
        </View>
        <AppText variant="strong" color="success" style={{ fontWeight: '800' }}>
          You earn {formatPaise(b.earning.net_paise)}
        </AppText>
      </View>
      {deadline ? <Countdown label={deadline.label} deadline={deadline.at} /> : null}
    </Card>
  );
}
