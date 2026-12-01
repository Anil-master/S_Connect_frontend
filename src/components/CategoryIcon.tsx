import { Pressable, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { activityLabel } from '@/lib/bookingStatus';
import { palette } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

const C = palette;

/** Two-tone filled drawings, one per backend activity slug, on a 48 x 48 grid. */
function Drawing({ slug }: { slug: string }) {
  switch (slug) {
    case 'food_coffee':
      return (
        <G>
          <Ellipse cx="23" cy="39" rx="15" ry="3.5" fill={C.borderStrong} />
          <Path
            d="M33 23 h2.5 a4.5 4.5 0 0 1 0 9 H32"
            stroke={C.coral}
            strokeWidth="3"
            fill="none"
          />
          <Path d="M10 20 H34 V28 Q34 38 22 38 Q10 38 10 28 Z" fill={C.coral} />
          <Rect x="10" y="19" width="24" height="3.5" rx="1.75" fill={C.terracotta} />
          <Path
            d="M16 15 q-2.5 -3 0 -6 M22 15 q-2.5 -3 0 -6 M28 15 q-2.5 -3 0 -6"
            stroke={C.terracotta}
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </G>
      );
    case 'museum_culture':
      return (
        <G>
          <Ellipse cx="24" cy="40" rx="17" ry="2.5" fill={C.borderStrong} />
          <Path d="M7 17 L24 7 L41 17 Z" fill={C.ink} />
          <Circle cx="24" cy="13.5" r="1.8" fill={C.coral} />
          <Rect x="7" y="17" width="34" height="3" fill={C.ink} />
          {[10.5, 18, 25.5, 33].map((x) => (
            <Rect key={x} x={x} y="21.5" width="4.5" height="12" fill={C.sky} />
          ))}
          <Rect x="6" y="34" width="36" height="4" rx="1" fill={C.ink} />
        </G>
      );
    case 'walk_park':
      return (
        <G>
          <Circle cx="35" cy="12" r="5.5" fill={C.terracotta} />
          <Path d="M3 41 Q14 22 27 30 Q36 35 45 26 V41 Z" fill={C.success} />
          <Path
            d="M15 41 Q19 34 26 33 Q31 32 34 30"
            stroke={C.white}
            strokeWidth="2"
            strokeDasharray="3 3"
            fill="none"
          />
          <Rect x="11" y="19" width="2.5" height="10" fill={C.ink} />
          <Circle cx="12.25" cy="17" r="5" fill={C.success} stroke={C.white} strokeWidth="1.5" />
        </G>
      );
    case 'movie':
      return (
        <G>
          <Ellipse cx="24" cy="41" rx="12" ry="2.5" fill={C.borderStrong} />
          {[
            [16, 19, 4.5],
            [22, 15.5, 5],
            [28, 15.5, 5],
            [33, 19, 4.5],
          ].map(([cx, cy, r]) => (
            <Circle
              key={cx}
              cx={cx}
              cy={cy}
              r={r}
              fill={C.white}
              stroke={C.borderStrong}
              strokeWidth="1.5"
            />
          ))}
          <Path
            d="M12 21 H36 L33 40 H15 Z"
            fill={C.white}
            stroke={C.borderStrong}
            strokeWidth="1"
          />
          <Path
            d="M14.5 21 H18.5 L19 40 H16.5 Z M22 21 H26 L25.6 40 H22.4 Z M29.5 21 H33.5 L31.5 40 H29 Z"
            fill={C.coral}
          />
        </G>
      );
    case 'shopping':
      return (
        <G>
          <Ellipse cx="24" cy="41" rx="14" ry="2.5" fill={C.borderStrong} />
          <Path
            d="M18 19 V14 a6 6 0 0 1 12 0 V19"
            stroke={C.ink}
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
          <Rect x="10" y="18" width="28" height="22" rx="4" fill={C.coral} />
          <Rect x="10" y="24" width="28" height="3.5" fill={C.terracotta} />
        </G>
      );
    case 'sports_fitness':
      return (
        <G>
          <Ellipse cx="24" cy="41" rx="12" ry="2.5" fill={C.borderStrong} />
          <Circle cx="24" cy="23" r="14" fill={C.blue} />
          <Path
            d="M10 23 H38 M24 9 Q15 23 24 37 M24 9 Q33 23 24 37"
            stroke={C.white}
            strokeWidth="2"
            fill="none"
          />
        </G>
      );
    case 'events_concerts':
      return (
        <G>
          <Path d="M8 15 H40 V20 a4 4 0 0 0 0 8 V33 H8 V28 a4 4 0 0 0 0 -8 Z" fill={C.coral} />
          <Path d="M31 16 V32" stroke={C.white} strokeWidth="1.8" strokeDasharray="2.5 2.5" />
          <Rect x="13" y="20" width="13" height="2.5" rx="1.25" fill={C.peach} />
          <Rect x="13" y="25" width="9" height="2.5" rx="1.25" fill={C.peach} />
        </G>
      );
    case 'city_tour':
      return (
        <G>
          <Ellipse cx="24" cy="41" rx="16" ry="2.5" fill={C.borderStrong} />
          <Rect x="23" y="6" width="2" height="6" fill={C.ink} />
          <Path d="M13 26 Q13 12 24 11 Q35 12 35 26 Z" fill={C.coral} />
          <Rect x="9" y="25" width="30" height="14" rx="1.5" fill={C.terracotta} />
          <Path d="M20.5 39 V32 Q24 27 27.5 32 V39 Z" fill={C.ink} />
          <Path d="M12 39 V34 Q14 31.5 16 34 V39 Z M32 39 V34 Q34 31.5 36 34 V39 Z" fill={C.ink} />
        </G>
      );
    case 'games_hobbies':
      return (
        <G>
          <Ellipse cx="24" cy="41" rx="13" ry="2.5" fill={C.borderStrong} />
          <Rect x="10" y="10" width="28" height="28" rx="7" fill={C.ink} />
          {[
            [17, 17],
            [31, 17],
            [24, 24],
            [17, 31],
            [31, 31],
          ].map(([cx, cy]) => (
            <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.6" fill={C.white} />
          ))}
        </G>
      );
    default:
      return (
        <G>
          <Circle cx="24" cy="24" r="15" fill={C.peach} />
          <Path d="M24 13 L27 21 L35 24 L27 27 L24 35 L21 27 L13 24 L21 21 Z" fill={C.coral} />
        </G>
      );
  }
}

/** Short tile labels; the full label (activityLabel) is used for accessibility. */
const SHORT_LABEL: Record<string, string> = {
  food_coffee: 'Coffee',
  walk_park: 'Walks',
  movie: 'Movies',
  shopping: 'Shopping',
  sports_fitness: 'Sports',
  museum_culture: 'Museums',
  events_concerts: 'Events',
  city_tour: 'City tours',
  games_hobbies: 'Games',
};

export function shortActivityLabel(slug: string): string {
  return SHORT_LABEL[slug] ?? activityLabel(slug);
}

/** The drawing alone, at any size. */
export function CategoryIcon({ slug, size = 48 }: { slug: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Drawing slug={slug} />
    </Svg>
  );
}

/** Selectable category tile with its label underneath (Discover). */
export function CategoryTile({
  slug,
  selected,
  onPress,
}: {
  slug: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={activityLabel(slug)}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ alignItems: 'center', gap: spacing.xs + 2, width: 84 }}
    >
      <View
        style={{
          width: 80,
          height: 80,
          borderRadius: radii.tile,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderWidth: 2,
          borderColor: selected ? colors.primary : colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CategoryIcon slug={slug} size={50} />
      </View>
      <AppText
        variant="small"
        numberOfLines={1}
        style={{ fontWeight: '700', color: selected ? colors.primary : colors.textSecondary }}
      >
        {shortActivityLabel(slug)}
      </AppText>
    </Pressable>
  );
}
