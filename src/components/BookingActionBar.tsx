import { View } from 'react-native';

import type { Booking } from '@/api/hooks';
import { bookingActions, type BookingAction } from '@/lib/bookingStatus';
import { formatPaise } from '@/lib/money';
import { useTheme } from '@/theme/theme';

import { Banner } from './Banner';
import { Button, type ButtonVariant } from './Button';
import { SafetyButton } from './SafetyButton';

type Props = {
  booking: Pick<Booking, 'status' | 'amount_paise'>;
  devTools: boolean;
  onAction: (action: BookingAction) => void;
  /** Action whose request is running (shows a spinner on that button). */
  busy?: BookingAction | null;
  startCodeVisible?: boolean;
  /** I already confirmed completion; the API does not return this, so the screen remembers it. */
  completionConfirmed?: boolean;
  /** The screen shows the SOS button itself (sticky footer). */
  hideSafety?: boolean;
};

const MAIN: readonly BookingAction[] = [
  'pay',
  'devSimulatePayment',
  'showStartCode',
  'markComplete',
];
const SIDE: readonly BookingAction[] = ['reportNoShow', 'raiseIssue', 'cancel'];

/**
 * The status-dependent buttons on the booking detail screen: main actions full width, the
 * secondary ones side by side, and the SOS stop last.
 */
export function BookingActionBar({
  booking,
  devTools,
  onAction,
  busy,
  startCodeVisible,
  completionConfirmed,
  hideSafety,
}: Props) {
  const { spacing } = useTheme();
  const actions = bookingActions(booking.status, { devTools });
  if (actions.length === 0) return null;
  const main = actions.filter((a) => MAIN.includes(a));
  const side = actions.filter((a) => SIDE.includes(a));
  const safety = !hideSafety && actions.includes('endEarlyForSafety');

  const button = (a: BookingAction, style?: object) => (
    <Button
      key={a}
      title={buttonTitle(a, booking.amount_paise, !!startCodeVisible)}
      variant={BUTTON_VARIANT[a]}
      loading={busy === a}
      onPress={() => onAction(a)}
      style={style}
    />
  );

  return (
    <View style={{ gap: spacing.md }}>
      {main.map((a) =>
        a === 'markComplete' && completionConfirmed ? (
          <Banner key={a} tone="success">
            You confirmed completion. Waiting for the companion to confirm too.
          </Banner>
        ) : (
          button(a)
        ),
      )}
      {side.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
          {side.map((a) => button(a, { flexGrow: 1, flexBasis: '40%', paddingHorizontal: 12 }))}
        </View>
      ) : null}
      {safety ? <SafetyButton onPress={() => onAction('endEarlyForSafety')} /> : null}
    </View>
  );
}

const BUTTON_VARIANT: Record<BookingAction, ButtonVariant> = {
  pay: 'primary',
  devSimulatePayment: 'dev',
  showStartCode: 'navy',
  markComplete: 'primary',
  endEarlyForSafety: 'danger',
  reportNoShow: 'secondary',
  raiseIssue: 'secondary',
  cancel: 'secondary',
};

function buttonTitle(a: BookingAction, amountPaise: number, startCodeVisible: boolean): string {
  switch (a) {
    case 'pay':
      return `Pay ${formatPaise(amountPaise)}`;
    case 'devSimulatePayment':
      return 'Dev: simulate payment';
    case 'showStartCode':
      return startCodeVisible ? 'Hide start code' : 'Show start code';
    case 'markComplete':
      return 'Mark complete';
    case 'endEarlyForSafety':
      return 'End early for safety';
    case 'reportNoShow':
      return 'Report no-show';
    case 'raiseIssue':
      return 'Raise an issue';
    case 'cancel':
      return 'Cancel booking';
  }
}
