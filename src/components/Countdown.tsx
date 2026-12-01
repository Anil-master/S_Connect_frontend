import { Clock } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { formatCountdown } from '@/lib/time';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

function useTick() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/**
 * "Pay within 24 min 10 s". Display only; the server expires bookings, not the app.
 * `pill` is the compact clock badge used on request cards ("3 h 12 min").
 */
export function Countdown({
  label,
  deadline,
  pill,
}: {
  label: string;
  deadline: string;
  pill?: boolean;
}) {
  const { colors, radii, spacing } = useTheme();
  const now = useTick();
  const left = formatCountdown(deadline, now);

  if (pill) {
    return (
      <View
        accessibilityLabel={left ? `${label} ${left}` : 'Deadline passed'}
        accessibilityLiveRegion="polite"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs + 2,
          backgroundColor: colors.primarySoft,
          borderRadius: radii.sm,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs + 2,
          alignSelf: 'flex-start',
        }}
      >
        <Icon icon={Clock} size={15} color="primaryPressed" />
        <AppText variant="small" style={{ color: colors.primaryPressed, fontWeight: '700' }}>
          {left ?? 'Ended'}
        </AppText>
      </View>
    );
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 }}>
      <Icon icon={Clock} size={15} color={left ? 'warning' : 'textMuted'} />
      <AppText
        variant="small"
        color={left ? 'warning' : 'textMuted'}
        style={{ fontWeight: '700', flexShrink: 1 }}
        accessibilityLiveRegion="polite"
      >
        {left ? `${label} ${left}` : 'Deadline passed – the status will update shortly'}
      </AppText>
    </View>
  );
}
