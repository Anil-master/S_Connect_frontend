import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { sanitizeStartCode } from '@/lib/companionBooking';

import { OtpInput } from '../OtpInput';

/** The check-in screen's wiring: 4 boxes, digits only. */
function StartCode({ onValue }: { onValue: (v: string) => void }) {
  const [code, setCode] = useState('');
  return (
    <OtpInput
      value={code}
      onChange={(t) => {
        const v = sanitizeStartCode(t);
        setCode(v);
        onValue(v);
      }}
      length={4}
      label="Start code"
      large
      oneTimeCode={false}
      testID="start-code-input"
    />
  );
}

describe('start code input', () => {
  it('shows four boxes and keeps only four digits', async () => {
    const onValue = jest.fn();
    await render(<StartCode onValue={onValue} />);
    expect(screen.getByLabelText('Start code, 0 of 4 digits entered')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('start-code-input'), '48-2a19');
    expect(onValue).toHaveBeenLastCalledWith('4821');
    expect(screen.getByLabelText('Start code, 4 of 4 digits entered')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
  });

  it('does not offer SMS autofill for a code read from the other phone', async () => {
    await render(<StartCode onValue={jest.fn()} />);
    const input = screen.getByTestId('start-code-input');
    expect(input.props.textContentType).toBe('none');
    expect(input.props.maxLength).toBe(4);
  });
});
