import { fireEvent, render, screen } from '@testing-library/react-native';

import type { BookingStatus } from '@/lib/bookingStatus';

import { BookingActionBar } from '../BookingActionBar';

async function renderBar(
  status: BookingStatus,
  opts: { devTools?: boolean; confirmed?: boolean } = {},
) {
  const onAction = jest.fn();
  await render(
    <BookingActionBar
      booking={{ status, amount_paise: 100_000 }}
      devTools={opts.devTools ?? false}
      onAction={onAction}
      completionConfirmed={opts.confirmed}
    />,
  );
  return onAction;
}

const buttonLabels = () => screen.queryAllByRole('button').map((b) => b.props.accessibilityLabel);

describe('<BookingActionBar />', () => {
  it.each<[BookingStatus, string[]]>([
    ['REQUESTED', ['Cancel booking']],
    ['ACCEPTED_AWAITING_PAYMENT', ['Pay ₹1,000', 'Cancel booking']],
    ['CONFIRMED', ['Show start code', 'Report no-show', 'Cancel booking', 'End early for safety']],
    ['IN_PROGRESS', ['Mark complete', 'Raise an issue', 'End early for safety']],
    ['COMPLETED', []],
    ['CANCELLED', []],
    ['EXPIRED', []],
    ['UNDER_REVIEW', []],
  ])('%s shows %j', async (status, labels) => {
    await renderBar(status);
    expect(buttonLabels()).toEqual(labels);
  });

  it('shows the dev payment button only when dev tools are on', async () => {
    await renderBar('ACCEPTED_AWAITING_PAYMENT', { devTools: true });
    expect(buttonLabels()).toEqual(['Pay ₹1,000', 'Dev: simulate payment', 'Cancel booking']);
  });

  it('reports which action was tapped', async () => {
    const onAction = await renderBar('IN_PROGRESS');
    await fireEvent.press(screen.getByRole('button', { name: 'End early for safety' }));
    expect(onAction).toHaveBeenCalledWith('endEarlyForSafety');
  });

  it('replaces "Mark complete" with a note once I confirmed, keeping the safety stop', async () => {
    await renderBar('IN_PROGRESS', { confirmed: true });
    expect(buttonLabels()).toEqual(['Raise an issue', 'End early for safety']);
    expect(screen.getByText(/Waiting for the companion/)).toBeTruthy();
  });
});
