/** Payout statuses from the backend -> words and colours. The backend decides every status. */
import type { components } from '@/api/schema';

import type { StatusTone } from './bookingStatus';

export type PayoutStatus = components['schemas']['PayoutStatus'];

export const PAYOUT_COPY: Record<PayoutStatus, { label: string; tone: StatusTone; help: string }> =
  {
    ON_HOLD: { label: 'On hold', tone: 'warning', help: 'This payout is waiting.' },
    ELIGIBLE: {
      label: 'Eligible',
      tone: 'info',
      help: 'Ready to be paid out in the next payout run.',
    },
    PROCESSING: {
      label: 'Processing',
      tone: 'accent',
      help: 'The transfer to your payout account has started.',
    },
    PAID: { label: 'Paid', tone: 'success', help: 'Paid to your payout account.' },
    FAILED: {
      label: 'Failed',
      tone: 'danger',
      help: 'The transfer failed. Our team will retry it or contact you.',
    },
  };
