import { View } from 'react-native';

import {
  companionActions,
  type CompanionAction,
  type CompanionBooking,
} from '@/lib/companionBooking';
import { useTheme } from '@/theme/theme';

import { Banner } from './Banner';
import { Button, type ButtonVariant } from './Button';
import { SafetyButton } from './SafetyButton';

type Props = {
  booking: Pick<
    CompanionBooking,
    'status' | 'check_in_opens_at' | 'no_show_opens_at' | 'end_at' | 'you_confirmed_completion'
  >;
  now: number;
  onAction: (action: CompanionAction) => void;
  busy?: CompanionAction | null;
  /** The screen shows the SOS button itself (sticky footer). */
  hideSafety?: boolean;
};

/** The status-dependent buttons on the companion's booking detail screen; SOS stop last. */
export function CompanionActionBar({ booking, now, onAction, busy, hideSafety }: Props) {
  const { spacing } = useTheme();
  const all = companionActions(booking, now);
  const actions = all.filter((a) => a !== 'endEarlyForSafety');
  const safety = !hideSafety && all.includes('endEarlyForSafety');
  const waiting = booking.status === 'IN_PROGRESS' && booking.you_confirmed_completion;
  if (actions.length === 0 && !safety && !waiting) return null;
  return (
    <View style={{ gap: spacing.md }}>
      {waiting ? (
        <Banner tone="success">
          You confirmed completion. Waiting for the customer to confirm too.
        </Banner>
      ) : null}
      {actions.map((a) => (
        <Button
          key={a}
          testID={`action-${a}`}
          title={TITLE[a]}
          variant={VARIANT[a]}
          loading={busy === a}
          disabled={!!busy && busy !== a}
          onPress={() => onAction(a)}
          style={a === 'enterStartCode' ? { minHeight: 64 } : undefined}
        />
      ))}
      {safety ? (
        <SafetyButton
          testID="action-endEarlyForSafety"
          disabled={!!busy}
          onPress={() => onAction('endEarlyForSafety')}
        />
      ) : null}
    </View>
  );
}

const TITLE: Record<CompanionAction, string> = {
  accept: 'Accept request',
  decline: 'Decline',
  enterStartCode: 'Enter start code',
  markComplete: 'Mark complete',
  reportNoShow: 'Report no-show',
  raiseIssue: 'Raise an issue',
  endEarlyForSafety: 'End early for safety',
};

const VARIANT: Record<CompanionAction, ButtonVariant> = {
  accept: 'primary',
  decline: 'secondary',
  enterStartCode: 'primary',
  markComplete: 'primary',
  reportNoShow: 'secondary',
  raiseIssue: 'secondary',
  endEarlyForSafety: 'danger',
};
