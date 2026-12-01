import { STATUS_LABEL, STATUS_TONE, type BookingStatus } from '@/lib/bookingStatus';

import { StatusPill } from './StatusPill';

export function StatusChip({ status }: { status: BookingStatus }) {
  return <StatusPill label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} />;
}
