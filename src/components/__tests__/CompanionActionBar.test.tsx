import { fireEvent, render, screen } from '@testing-library/react-native';

import type { BookingStatus } from '@/lib/bookingStatus';

import { CompanionActionBar } from '../CompanionActionBar';

const START = Date.parse('2026-12-03T05:30:00Z');
const min = (n: number) => n * 60_000;

async function renderBar(status: BookingStatus, now: number, confirmed = false) {
  const onAction = jest.fn();
  await render(
    <CompanionActionBar
      booking={{
        status,
        check_in_opens_at: new Date(START - min(15)).toISOString(),
        no_show_opens_at: new Date(START + min(20)).toISOString(),
        end_at: new Date(START + min(120)).toISOString(),
        you_confirmed_completion: confirmed,
      }}
      now={now}
      onAction={onAction}
    />,
  );
  return onAction;
}

const buttonLabels = () => screen.queryAllByRole('button').map((b) => b.props.accessibilityLabel);

describe('<CompanionActionBar /> (companion view)', () => {
  it.each<[BookingStatus, number, string[]]>([
    ['REQUESTED', START - min(600), ['Accept request', 'Decline']],
    ['ACCEPTED_AWAITING_PAYMENT', START - min(60), []],
    ['CONFIRMED', START - min(60), ['End early for safety']],
    ['CONFIRMED', START - min(10), ['Enter start code', 'End early for safety']],
    ['CONFIRMED', START + min(25), ['Enter start code', 'Report no-show', 'End early for safety']],
    ['IN_PROGRESS', START + min(30), ['Mark complete', 'Raise an issue', 'End early for safety']],
    ['COMPLETED', START + min(300), []],
    ['NO_SHOW_REPORTED', START + min(30), []],
    ['UNDER_REVIEW', START + min(30), []],
  ])('%s at t%+d ms shows %j', async (status, now, labels) => {
    await renderBar(status, now);
    expect(buttonLabels()).toEqual(labels);
  });

  it('replaces Mark complete with a waiting note after I confirmed', async () => {
    await renderBar('IN_PROGRESS', START + min(130), true);
    expect(buttonLabels()).toEqual(['Raise an issue', 'End early for safety']);
    expect(screen.getByText(/Waiting for the customer to confirm/)).toBeTruthy();
  });

  it('reports the pressed action', async () => {
    const onAction = await renderBar('CONFIRMED', START);
    await fireEvent.press(screen.getByTestId('action-enterStartCode'));
    await fireEvent.press(screen.getByTestId('action-endEarlyForSafety'));
    expect(onAction.mock.calls).toEqual([['enterStartCode'], ['endEarlyForSafety']]);
  });
});
