import * as Location from 'expo-location';
import { router } from 'expo-router';
import {
  Calendar,
  Check,
  MapPin,
  Navigation,
  Search,
  SlidersHorizontal,
  User,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCompanionSearch, type Schemas, type SearchParams } from '@/api/hooks';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CategoryTile } from '@/components/CategoryIcon';
import { SelectChip } from '@/components/Chip';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { IllustratedCover } from '@/components/IllustratedCover';
import { TextField } from '@/components/TextField';
import { toast } from '@/components/Toast';
import { ACTIVITY_LABEL, activityLabel } from '@/lib/bookingStatus';
import { DEFAULT_CITY } from '@/lib/config';
import { formatPaise, rupeesToPaise } from '@/lib/money';
import { formatIstDayLabel, istMidnight, istParts, nextIstDays } from '@/lib/time';
import { useTheme } from '@/theme/theme';

type Where = { kind: 'city'; city: string } | { kind: 'near'; lat: number; lng: number };
type Filters = {
  activity?: string;
  minRupees?: string;
  maxRupees?: string;
  language?: string;
  date?: string;
};

function toParams(where: Where | null, f: Filters): SearchParams | null {
  if (!where) return null;
  const base: SearchParams =
    where.kind === 'city'
      ? { city: where.city }
      : { lat: where.lat, lng: where.lng, radius_km: 25, sort: 'distance' };
  const min = Number(f.minRupees);
  const max = Number(f.maxRupees);
  return {
    ...base,
    activity: f.activity || undefined,
    language: f.language?.trim() || undefined,
    available_on: f.date || undefined,
    min_price_paise: f.minRupees && min > 0 ? rupeesToPaise(min) : undefined,
    max_price_paise: f.maxRupees && max > 0 ? rupeesToPaise(max) : undefined,
  };
}

/** Today, tomorrow and the coming Saturday (today if it is already the weekend), as IST day keys. */
function quickDays(days: readonly string[]) {
  const weekdayOf = (d: string) => istParts(istMidnight(d).getTime() + 3_600_000).weekday;
  const weekend = days.find((d) => weekdayOf(d) === 6 || weekdayOf(d) === 0) ?? days[0];
  return { today: days[0], tomorrow: days[1], weekend };
}

function greeting(now = new Date()): string {
  const h = istParts(now).hour;
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** "Free today" / "Free tomorrow" / "Free on Sat, 6 Dec" for the active date filter. */
function freeLabel(day: string): string {
  const l = formatIstDayLabel(day);
  return l === 'Today' || l === 'Tomorrow' ? `Free ${l.toLowerCase()}` : `Free on ${l}`;
}

export default function DiscoverTab() {
  const { colors, fonts, radii, spacing, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const days = useMemo(() => nextIstDays(7), []);
  const quick = useMemo(() => quickDays(days), [days]);
  const [cityText, setCityText] = useState(DEFAULT_CITY);
  const [where, setWhere] = useState<Where | null>(
    DEFAULT_CITY ? { kind: 'city', city: DEFAULT_CITY } : null,
  );
  // "Tonight" is the default quick date.
  const [filters, setFilters] = useState<Filters>(() => ({ date: quick.today }));
  const [draft, setDraft] = useState<Filters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [askLocation, setAskLocation] = useState(false);
  const [locating, setLocating] = useState(false);

  const params = useMemo(() => toParams(where, filters), [where, filters]);
  const search = useCompanionSearch(params);
  const items = search.data?.pages.flatMap((p) => p.items) ?? [];
  const panelFilterCount = [filters.minRupees, filters.maxRupees, filters.language].filter(
    Boolean,
  ).length;

  const searchCity = () => {
    const city = cityText.trim();
    if (city.length < 2) {
      toast.error('Type a city name, or use "Near me"');
      return;
    }
    setWhere({ kind: 'city', city });
  };

  const useNearMe = async () => {
    setAskLocation(false);
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        toast.info('Location is off, so we are searching by city instead.');
        searchCity();
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setWhere({ kind: 'near', lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch {
      toast.info('Could not get your location. Searching by city instead.');
      searchCity();
    } finally {
      setLocating(false);
    }
  };

  const setDate = (date: string | undefined) => setFilters((f) => ({ ...f, date }));
  const toggleDate = (date: string | undefined) =>
    setDate(filters.date === date ? undefined : date);
  const openFilters = () => {
    setDraft(filters);
    setShowFilters((s) => !s);
  };
  const otherDate =
    !!filters.date && ![quick.today, quick.tomorrow, quick.weekend].includes(filters.date);

  const header = (
    <View style={{ gap: spacing.lg + 2, paddingBottom: spacing.sm }}>
      {/* Location, greeting and profile shortcut */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              where?.kind === 'near' ? 'Searching near you. Change' : 'Use my location'
            }
            onPress={() => setAskLocation(true)}
            disabled={locating}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.xs + 2,
              minHeight: 32,
            }}
          >
            <Icon icon={where?.kind === 'near' ? Navigation : MapPin} size={18} color="primary" />
            <AppText variant="strong" color="textSecondary" style={{ fontWeight: '600' }}>
              {locating
                ? 'Locating…'
                : where?.kind === 'near'
                  ? 'Near you'
                  : where?.kind === 'city'
                    ? where.city
                    : 'Choose a city'}
            </AppText>
          </Pressable>
          <AppText variant="display" accessibilityRole="header">
            {greeting()}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Your profile"
          onPress={() => router.navigate('/profile')}
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            backgroundColor: colors.ink,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon icon={User} size={24} tint={colors.textOnAccent} />
        </Pressable>
      </View>

      {/* City search + filters */}
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            backgroundColor: colors.surface,
            borderRadius: radii.md + 4,
            paddingLeft: spacing.lg + 2,
            paddingRight: spacing.sm,
            minHeight: 64,
          },
          shadows.card,
        ]}
      >
        <Icon icon={Search} size={22} color="textMuted" />
        <TextInput
          accessibilityLabel="City"
          placeholder="Which city? e.g. Jaipur"
          placeholderTextColor={colors.textMuted}
          value={cityText}
          onChangeText={setCityText}
          onSubmitEditing={searchCity}
          returnKeyType="search"
          autoCapitalize="words"
          style={{
            flex: 1,
            minHeight: 48,
            fontFamily: fonts.medium,
            fontSize: 17,
            color: colors.ink,
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={panelFilterCount ? `Filters, ${panelFilterCount} on` : 'Filters'}
          accessibilityState={{ expanded: showFilters }}
          onPress={openFilters}
          style={{
            width: 48,
            height: 48,
            borderRadius: radii.sm + 2,
            backgroundColor: colors.ink,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon icon={SlidersHorizontal} size={22} tint={colors.textOnAccent} />
          {panelFilterCount ? (
            <View
              style={{
                position: 'absolute',
                top: 6,
                right: 6,
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: colors.primary,
              }}
            />
          ) : null}
        </Pressable>
      </View>

      {/* Categories */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.md }}
        style={{ marginHorizontal: -spacing.xl }}
        contentInset={{ left: 0, right: 0 }}
      >
        <View style={{ width: spacing.xl - spacing.md }} />
        {Object.keys(ACTIVITY_LABEL).map((slug) => (
          <CategoryTile
            key={slug}
            slug={slug}
            selected={filters.activity === slug}
            onPress={() =>
              setFilters((f) => ({ ...f, activity: f.activity === slug ? undefined : slug }))
            }
          />
        ))}
        <View style={{ width: spacing.xl - spacing.md }} />
      </ScrollView>

      {/* Quick dates */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm + 2 }}
      >
        <SelectChip
          label="Tonight"
          selected={filters.date === quick.today}
          onPress={() => toggleDate(quick.today)}
        />
        <SelectChip
          label="Tomorrow"
          selected={filters.date === quick.tomorrow}
          onPress={() => toggleDate(quick.tomorrow)}
        />
        {quick.weekend !== quick.today && quick.weekend !== quick.tomorrow ? (
          <SelectChip
            label="This weekend"
            selected={filters.date === quick.weekend}
            onPress={() => toggleDate(quick.weekend)}
          />
        ) : null}
        <SelectChip
          icon={Calendar}
          label={otherDate && filters.date ? formatIstDayLabel(filters.date) : undefined}
          accessibilityLabel="Pick a date"
          selected={otherDate}
          onPress={openFilters}
        />
      </ScrollView>

      {showFilters ? (
        <Card style={{ gap: spacing.md }}>
          <AppText variant="strong">Activity</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <SelectChip
                label="Any"
                selected={!draft.activity}
                onPress={() => setDraft({ ...draft, activity: undefined })}
              />
              {Object.keys(ACTIVITY_LABEL).map((slug) => (
                <SelectChip
                  key={slug}
                  label={activityLabel(slug)}
                  selected={draft.activity === slug}
                  onPress={() => setDraft({ ...draft, activity: slug })}
                />
              ))}
            </View>
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <TextField
                label="Min ₹/hour"
                keyboardType="number-pad"
                value={draft.minRupees ?? ''}
                onChangeText={(t) => setDraft({ ...draft, minRupees: t.replace(/\D/g, '') })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <TextField
                label="Max ₹/hour"
                keyboardType="number-pad"
                value={draft.maxRupees ?? ''}
                onChangeText={(t) => setDraft({ ...draft, maxRupees: t.replace(/\D/g, '') })}
              />
            </View>
          </View>
          <TextField
            label="Language"
            placeholder="e.g. Hindi"
            value={draft.language ?? ''}
            onChangeText={(t) => setDraft({ ...draft, language: t })}
            autoCapitalize="words"
          />
          <AppText variant="strong">Available on</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <SelectChip
                label="Any day"
                selected={!draft.date}
                onPress={() => setDraft({ ...draft, date: undefined })}
              />
              {days.map((d) => (
                <SelectChip
                  key={d}
                  label={formatIstDayLabel(d)}
                  selected={draft.date === d}
                  onPress={() => setDraft({ ...draft, date: d })}
                />
              ))}
            </View>
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button
              title="Clear"
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => {
                setDraft({});
                setFilters({});
                setShowFilters(false);
              }}
            />
            <Button
              title="Apply"
              style={{ flex: 1 }}
              onPress={() => {
                setFilters(draft);
                setShowFilters(false);
              }}
            />
          </View>
        </Card>
      ) : null}
      {where ? (
        <AppText variant="small" color="textMuted">
          {where.kind === 'city' ? `Companions in ${where.city}` : 'Companions within 25 km of you'}
          {filters.activity ? ` · ${activityLabel(filters.activity)}` : ''}
        </AppText>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={items}
        keyExtractor={(c) => c.companion_id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: spacing.xl,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: spacing.xxl,
          gap: spacing.lg + 2,
          maxWidth: 720,
          width: '100%',
          alignSelf: 'center',
        }}
        renderItem={({ item }) => <CompanionCard c={item} date={filters.date} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (search.hasNextPage && !search.isFetchingNextPage) void search.fetchNextPage();
        }}
        refreshControl={
          <RefreshControl
            refreshing={search.isRefetching && !search.isFetchingNextPage}
            onRefresh={() => void search.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          !where ? (
            <EmptyState
              title="Where are you looking?"
              message="Search a city or use your location."
              illustration="walk_park"
            />
          ) : search.isPending ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
          ) : search.isError ? (
            <EmptyState
              title="Could not load companions"
              action={
                <Button title="Try again" variant="secondary" onPress={() => search.refetch()} />
              }
            />
          ) : (
            <EmptyState
              title="No companions found"
              message={
                filters.date
                  ? 'Nobody is free that day yet. Try another date, or fewer filters.'
                  : 'Try another city or fewer filters.'
              }
              illustration="food_coffee"
            />
          )
        }
        ListFooterComponent={
          search.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined
        }
      />
      <ConfirmSheet
        visible={askLocation}
        title="Use your location?"
        confirmLabel="Allow location"
        onClose={() => setAskLocation(false)}
        onConfirm={useNearMe}
      >
        We use your location once, only to sort companions by distance. It is not stored or shared
        with companions. If you prefer, search by city instead.
      </ConfirmSheet>
    </View>
  );
}

function CompanionCard({ c, date }: { c: Schemas['CompanionCard']; date?: string }) {
  const { colors, radii, spacing } = useTheme();
  const activities = c.activities.map(activityLabel).join(', ');
  return (
    <Card
      flush
      accessibilityLabel={`${c.display_name}${c.identity_verified ? ', ID verified' : ''}, from ${formatPaise(c.from_price_paise)} per hour${date ? `, ${freeLabel(date)}` : ''}`}
      onPress={() => router.push({ pathname: '/companions/[id]', params: { id: c.companion_id } })}
    >
      <IllustratedCover seed={c.companion_id} height={170}>
        <View
          style={{
            position: 'absolute',
            top: spacing.lg,
            left: spacing.lg,
            right: spacing.lg,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          {c.identity_verified ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs + 2,
                backgroundColor: colors.surface,
                borderRadius: radii.pill,
                paddingHorizontal: spacing.md + 2,
                paddingVertical: spacing.xs + 3,
              }}
            >
              <Icon icon={Check} size={16} color="success" strokeWidth={2.6} />
              <AppText variant="small" style={{ fontWeight: '700' }}>
                ID verified
              </AppText>
            </View>
          ) : (
            <View />
          )}
          {c.distance_km != null ? (
            <View
              style={{
                backgroundColor: colors.ink,
                opacity: 0.8,
                borderRadius: radii.pill,
                paddingHorizontal: spacing.md + 2,
                paddingVertical: spacing.xs + 3,
              }}
            >
              <AppText variant="small" style={{ color: colors.textOnAccent, fontWeight: '800' }}>
                ~{c.distance_km} km
              </AppText>
            </View>
          ) : null}
        </View>
        <View style={{ position: 'absolute', left: spacing.xl, bottom: -6 }}>
          <Avatar name={c.display_name} seed={c.companion_id} size={64} ring />
        </View>
      </IllustratedCover>
      <View style={{ padding: spacing.xl, paddingTop: spacing.lg, gap: spacing.xs + 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
          <AppText
            numberOfLines={1}
            style={{ flex: 1, fontSize: 24, lineHeight: 30, fontWeight: '800' }}
          >
            {c.display_name}
          </AppText>
          <AppText color="textMuted">
            from{' '}
            <AppText style={{ fontSize: 22, fontWeight: '800', color: colors.primary }}>
              {formatPaise(c.from_price_paise)}
            </AppText>
            /hr
          </AppText>
        </View>
        <AppText color="textSecondary" numberOfLines={1}>
          {activities}
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            {date ? (
              <>
                <View
                  style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.success }}
                />
                <AppText variant="strong" color="success" numberOfLines={1}>
                  {freeLabel(date)}
                </AppText>
              </>
            ) : (
              <AppText variant="small" color="textMuted" numberOfLines={1}>
                {[c.city, c.languages.join(', ')].filter(Boolean).join(' · ')}
              </AppText>
            )}
          </View>
          <AppText variant="small" color="textSecondary" style={{ fontWeight: '600' }}>
            Free cancel 24h
          </AppText>
        </View>
      </View>
    </Card>
  );
}
