import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useMyListings, useSetListingActive } from '@/api/companionHooks';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Tag } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { ToggleRow } from '@/components/ToggleRow';
import { activityLabel } from '@/lib/bookingStatus';
import { listingPrice } from '@/lib/listings';
import { useTheme } from '@/theme/theme';

/** My listings with an active toggle; tap to edit. */
export default function ListingsTab() {
  const { colors, spacing } = useTheme();
  const listings = useMyListings();
  const setActive = useSetListingActive();

  return (
    <Screen
      refreshing={listings.isRefetching}
      onRefresh={() => void listings.refetch()}
      footer={
        <Button
          title="New listing"
          onPress={() =>
            router.push({ pathname: '/companion/listing/[id]', params: { id: 'new' } })
          }
        />
      }
    >
      {listings.isPending ? <ActivityIndicator color={colors.accent} /> : null}
      {listings.data?.length === 0 ? (
        <EmptyState
          title="No listings yet"
          message="A listing is an activity customers can book with you, with its price."
        />
      ) : null}
      {listings.data?.map((l) => (
        <Card
          key={l.id}
          onPress={() => router.push({ pathname: '/companion/listing/[id]', params: { id: l.id } })}
          accessibilityLabel={`${l.title}, ${listingPrice(l)}, ${l.active ? 'active' : 'inactive'}`}
        >
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <AppText variant="subheading" style={{ flex: 1 }}>
              {l.title}
            </AppText>
            <AppText variant="strong" color="accent">
              {listingPrice(l)}
            </AppText>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            <Tag label={activityLabel(l.category)} />
            <Tag label={l.active ? 'Active' : 'Inactive'} tone={l.active ? 'success' : 'neutral'} />
          </View>
          <ToggleRow
            label="Customers can book this"
            value={l.active ?? true}
            disabled={setActive.isPending}
            onChange={(active) => setActive.mutate({ id: l.id, active })}
          />
        </Card>
      ))}
      <AppText variant="caption" color="textMuted">
        Turning a listing off or changing its price never affects bookings already made.
      </AppText>
    </Screen>
  );
}
