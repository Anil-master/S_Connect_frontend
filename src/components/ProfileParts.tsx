import { router } from 'expo-router';
import {
  BadgeCheck,
  ChevronLeft,
  CircleAlert,
  Clapperboard,
  Coffee,
  Dices,
  Dumbbell,
  Footprints,
  Landmark,
  Lock,
  Map as MapIcon,
  Shield,
  ShoppingBag,
  Sparkle,
  Ticket,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';

import type { Schemas, useCompanion } from '@/api/hooks';
import { formatPaise } from '@/lib/money';
import { formatDuration, istMidnight, istParts } from '@/lib/time';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { Tag } from './Chip';
import { Icon } from './Icon';

export type PublicProfile = NonNullable<ReturnType<typeof useCompanion>['data']>;
type Listing = Schemas['Listing'];

const LINE_ICON: Record<string, LucideIcon> = {
  food_coffee: Coffee,
  walk_park: Footprints,
  movie: Clapperboard,
  shopping: ShoppingBag,
  sports_fitness: Dumbbell,
  museum_culture: Landmark,
  events_concerts: Ticket,
  city_tour: MapIcon,
  games_hobbies: Dices,
};

export function activityLineIcon(slug: string): LucideIcon {
  return LINE_ICON[slug] ?? Sparkle;
}

/** Round white back button that floats over a cover. */
export function FloatingBack({ top }: { top: number }) {
  const { colors, shadows } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/discover'))}
      style={[
        {
          position: 'absolute',
          top,
          left: 20,
          width: 52,
          height: 52,
          borderRadius: 26,
          backgroundColor: colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        },
        shadows.card,
      ]}
    >
      <Icon icon={ChevronLeft} size={24} color="ink" strokeWidth={2.4} />
    </Pressable>
  );
}

/** Name card (overlapping the cover), bio and interest chips. */
export function ProfileIntro({ profile: p }: { profile: PublicProfile }) {
  const { colors, radii, spacing, shadows } = useTheme();
  const meta = [p.city, p.languages.join(', ')].filter(Boolean).join(' · ');
  return (
    <View style={{ gap: spacing.lg }}>
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.lg,
            backgroundColor: colors.surface,
            borderRadius: radii.cardLg,
            padding: spacing.lg + 2,
          },
          shadows.card,
        ]}
      >
        <Avatar name={p.display_name} seed={p.companion_id} size={72} />
        <View style={{ flex: 1, gap: spacing.xxs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <AppText variant="displaySm" accessibilityRole="header" style={{ flexShrink: 1 }}>
              {p.display_name}
            </AppText>
            {p.identity_verified ? (
              <BadgeCheck
                size={24}
                color={colors.surface}
                fill={colors.success}
                strokeWidth={2.2}
                accessibilityLabel="ID verified"
              />
            ) : null}
          </View>
          {meta ? (
            <AppText variant="small" color="textMuted">
              {meta}
            </AppText>
          ) : null}
        </View>
      </View>
      {p.bio ? (
        <AppText color="textSecondary" style={{ fontSize: 16, lineHeight: 25 }}>
          {p.bio}
        </AppText>
      ) : null}
      {p.interests.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {p.interests.map((i) => (
            <Tag key={i} label={i} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** "₹600" + "/hr", or "₹1,500" + " · 3 h" for packages. */
function priceParts(l: Listing): [string, string] {
  if (l.listing_type === 'PACKAGE' && l.package_price_paise != null) {
    return [
      formatPaise(l.package_price_paise),
      ` · ${formatDuration(l.package_duration_minutes ?? 0)}`,
    ];
  }
  return l.hourly_rate_paise != null ? [formatPaise(l.hourly_rate_paise), '/hr'] : ['', ''];
}

/** Horizontal experience tiles; the selected one is navy with a saffron price. */
export function ExperiencePicker({
  listings,
  selectedId,
  onSelect,
}: {
  listings: readonly Listing[];
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const { colors, radii, spacing, shadows } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: 2 }}
      style={{ marginVertical: -spacing.sm }}
    >
      {listings.map((l) => {
        const selected = l.id === selectedId;
        const [price, unit] = priceParts(l);
        return (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${l.title}, ${price}${unit}`}
            disabled={!onSelect}
            onPress={() => onSelect?.(l.id)}
            style={[
              {
                width: 172,
                minHeight: 150,
                borderRadius: radii.tile,
                padding: spacing.lg,
                gap: spacing.md,
                justifyContent: 'space-between',
                backgroundColor: selected ? colors.ink : colors.surface,
              },
              selected ? null : shadows.card,
            ]}
          >
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: radii.sm,
                backgroundColor: selected ? colors.primary : colors.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon
                icon={activityLineIcon(l.category)}
                size={22}
                tint={selected ? colors.textOnAccent : colors.primary}
              />
            </View>
            <AppText
              variant="strong"
              numberOfLines={2}
              style={{ color: selected ? colors.textOnAccent : colors.ink, fontWeight: '800' }}
            >
              {l.title}
            </AppText>
            <AppText
              style={{
                fontSize: 22,
                lineHeight: 28,
                fontWeight: '800',
                color: selected ? colors.saffron : colors.primary,
              }}
            >
              {price}
              <AppText
                variant="small"
                style={{ color: selected ? colors.textOnInk : colors.textMuted }}
              >
                {unit}
              </AppText>
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Green strip of safety promises shown before booking. */
export function SafetyStrip() {
  const { colors, radii, spacing } = useTheme();
  const items: [LucideIcon, string][] = [
    [Shield, 'Public places'],
    [Lock, 'Start code'],
    [CircleAlert, 'SOS ready'],
  ];
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: spacing.sm,
        backgroundColor: colors.successMuted,
        borderRadius: radii.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
      }}
    >
      {items.map(([icon, label]) => (
        <View
          key={label}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 }}
        >
          <Icon icon={icon} size={16} color="success" />
          <AppText variant="small" color="success" style={{ fontWeight: '700' }}>
            {label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Day tiles (weekday over date) for IST day keys. */
export function DayPicker({
  days,
  selected,
  onSelect,
}: {
  days: readonly string[];
  selected?: string;
  onSelect: (day: string) => void;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm + 2 }}
    >
      {days.map((d) => {
        const p = istParts(istMidnight(d).getTime() + 3_600_000);
        const on = d === selected;
        return (
          <Pressable
            key={d}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${WEEKDAY[p.weekday]} ${p.day}`}
            onPress={() => onSelect(d)}
            style={{
              width: 64,
              height: 72,
              borderRadius: radii.md,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? colors.ink : colors.surface,
              borderWidth: on ? 0 : 1.5,
              borderColor: colors.border,
            }}
          >
            <AppText
              variant="small"
              style={{ color: on ? colors.textOnAccent : colors.textSecondary, fontWeight: '600' }}
            >
              {WEEKDAY[p.weekday]}
            </AppText>
            <AppText
              style={{
                fontSize: 22,
                lineHeight: 28,
                fontWeight: '800',
                color: on ? colors.textOnAccent : colors.ink,
              }}
            >
              {p.day}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
