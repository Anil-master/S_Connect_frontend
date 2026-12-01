import type { StatusTone } from './bookingStatus';

/** Backend customer_verification values -> plain words. Unknown values are shown as-is. */
export const VERIFICATION_COPY: Record<string, { label: string; tone: StatusTone; help: string }> =
  {
    NOT_STARTED: {
      label: 'Not verified',
      tone: 'warning',
      help: 'Verify your identity once to start requesting bookings.',
    },
    PENDING: {
      label: 'Verification in progress',
      tone: 'info',
      help: 'We are checking your documents. This usually takes a few minutes.',
    },
    MANUAL_REVIEW: {
      label: 'Being reviewed',
      tone: 'info',
      help: 'A member of our team is reviewing your verification. We will notify you.',
    },
    VERIFIED: { label: 'Verified', tone: 'success', help: 'You can request bookings.' },
    REJECTED: {
      label: 'Verification unsuccessful',
      tone: 'danger',
      help: 'We could not verify you. Please contact support to try again.',
    },
  };

export function verificationCopy(status: string | undefined) {
  return (
    VERIFICATION_COPY[status ?? ''] ?? {
      label: status ?? 'Unknown',
      tone: 'neutral' as const,
      help: '',
    }
  );
}
