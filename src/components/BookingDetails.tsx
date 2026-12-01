import type { Booking } from '@/api/hooks';
import { activityLabel } from '@/lib/bookingStatus';
import { formatPaise } from '@/lib/money';
import { formatDuration, formatIstRange } from '@/lib/time';

import { AppText } from './AppText';
import { Card } from './Card';
import { IncExc } from './ListingCard';
import { Row } from './Section';

/** Booking facts exactly as the backend returned them (price included; never computed here). */
export function BookingDetails({ b }: { b: Booking }) {
  return (
    <Card>
      <AppText variant="subheading">Details</AppText>
      <Row label="Activity" value={activityLabel(b.category)} />
      <Row label="When (IST)" value={formatIstRange(b.start_at, b.end_at)} />
      <Row label="Duration" value={formatDuration(b.duration_minutes)} />
      <Row label="Meeting place" value={b.meeting_point.label} />
      <Row
        label="Total"
        value={
          <AppText variant="subheading" color="primary">
            {formatPaise(b.amount_paise)}
          </AppText>
        }
      />
      <IncExc inclusions={b.inclusions} exclusions={b.exclusions} />
    </Card>
  );
}
