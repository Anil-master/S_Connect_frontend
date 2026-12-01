import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { usePayouts } from '@/api/companionHooks';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { Row } from '@/components/Section';
import { StatusPill } from '@/components/StatusPill';
import { activityLabel } from '@/lib/bookingStatus';
import { formatPaise } from '@/lib/money';
import { PAYOUT_COPY } from '@/lib/payouts';
import { formatIstDateTime } from '@/lib/time';
import { useTheme } from '@/theme/theme';

/** Payouts per completed booking: gross, commission, net and status, as the backend reports. */
export default function EarningsTab() {
  const { colors, spacing } = useTheme();
  const payouts = usePayouts();
  const { refetch } = payouts;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  const data = payouts.data;

  return (
    <Screen refreshing={payouts.isRefetching} onRefresh={() => void refetch()}>
      {payouts.isPending ? <ActivityIndicator color={colors.primary} /> : null}
      {data ? (
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Card style={{ flex: 1, backgroundColor: colors.successMuted, boxShadow: 'none' }}>
            <AppText variant="small" color="success" style={{ fontWeight: '700' }}>
              Paid out
            </AppText>
            <AppText style={{ fontSize: 24, lineHeight: 30, fontWeight: '800' }}>
              {formatPaise(data.paid_net_paise)}
            </AppText>
          </Card>
          <Card style={{ flex: 1, backgroundColor: colors.ink }}>
            <AppText variant="small" style={{ color: colors.textOnInk, fontWeight: '700' }}>
              Not paid yet
            </AppText>
            <AppText
              style={{ fontSize: 24, lineHeight: 30, fontWeight: '800', color: colors.saffron }}
            >
              {formatPaise(data.unpaid_net_paise)}
            </AppText>
          </Card>
        </View>
      ) : null}
      {data?.items.length === 0 ? (
        <EmptyState
          title="No earnings yet"
          message="A payout appears here when a booking completes."
        />
      ) : null}
      {data?.items.map((p) => {
        const copy = PAYOUT_COPY[p.status];
        return (
          <Card key={p.payout_id}>
            <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
              <AppText variant="subheading" style={{ flex: 1 }}>
                {p.listing_title || activityLabel(p.category)}
              </AppText>
              <StatusPill label={copy.label} tone={copy.tone} />
            </View>
            <AppText variant="caption" color="textMuted">
              {formatIstDateTime(p.booking_start_at)} IST
            </AppText>
            <Row label="Gross" value={formatPaise(p.gross_paise)} />
            <Row label="Commission" value={`− ${formatPaise(p.commission_paise)}`} />
            <Row
              label="Net to you"
              value={
                <AppText variant="subheading" color="success">
                  {formatPaise(p.net_paise)}
                </AppText>
              }
            />
            <AppText variant="caption" color={p.status === 'ON_HOLD' ? 'warning' : 'textMuted'}>
              {p.status === 'ON_HOLD' && p.hold_reason ? p.hold_reason : copy.help}
            </AppText>
          </Card>
        );
      })}
    </Screen>
  );
}
