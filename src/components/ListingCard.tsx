import { Check, X } from 'lucide-react-native';
import { View } from 'react-native';

import type { Schemas } from '@/api/hooks';
import { activityLabel } from '@/lib/bookingStatus';
import { formatPaise } from '@/lib/money';
import { formatDuration } from '@/lib/time';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Card } from './Card';
import { Tag } from './Chip';
import { Icon } from './Icon';

export function ListingCard({ l }: { l: Schemas['Listing'] }) {
  const { spacing } = useTheme();
  const price =
    l.listing_type === 'PACKAGE' && l.package_price_paise != null
      ? `${formatPaise(l.package_price_paise)} for ${formatDuration(l.package_duration_minutes ?? 0)}`
      : l.hourly_rate_paise != null
        ? `${formatPaise(l.hourly_rate_paise)}/hr`
        : '';
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm }}>
        <AppText variant="subheading" style={{ flex: 1 }}>
          {l.title}
        </AppText>
        <AppText variant="strong" color="primary" style={{ fontWeight: '800' }}>
          {price}
        </AppText>
      </View>
      <Tag label={activityLabel(l.category)} />
      {l.description ? <AppText color="textMuted">{l.description}</AppText> : null}
      <IncExc inclusions={l.inclusions ?? []} exclusions={l.exclusions ?? []} />
    </Card>
  );
}

export function IncExc({ inclusions, exclusions }: { inclusions: string[]; exclusions: string[] }) {
  const { spacing } = useTheme();
  if (!inclusions.length && !exclusions.length) return null;
  return (
    <View style={{ gap: spacing.xs }}>
      {inclusions.map((i) => (
        <View
          key={`i-${i}`}
          style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}
        >
          <Icon icon={Check} size={16} color="success" strokeWidth={2.4} label="Included" />
          <AppText variant="small" style={{ flex: 1 }}>
            {i}
          </AppText>
        </View>
      ))}
      {exclusions.map((e) => (
        <View
          key={`e-${e}`}
          style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}
        >
          <Icon icon={X} size={16} color="danger" strokeWidth={2.4} label="Not included" />
          <AppText variant="small" color="textMuted" style={{ flex: 1 }}>
            {e}
          </AppText>
        </View>
      ))}
    </View>
  );
}
