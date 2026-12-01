import type { ReactNode } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { coverTones, hashString } from '@/theme/tokens';

/** Arch and dome shapes for the skyline, in a 0..400 x 0..200 viewBox (ground at y=150). */
const SKYLINES = [
  // Two domes with a low arch between them.
  'M0 150 V120 H40 V112 Q70 60 100 112 V120 H150 Q170 98 190 120 H240 V108 Q275 52 310 108 V120 H400 V150 Z',
  // A tall gateway arch flanked by small domes.
  'M0 150 V124 H30 Q55 96 80 124 H140 V96 Q200 20 260 96 V124 H320 Q345 96 370 124 H400 V150 Z',
  // Row of three arches.
  'M0 150 V118 H20 Q60 70 100 118 H150 Q200 64 250 118 H300 Q340 70 380 118 H400 V150 Z',
] as const;

/** Dark doorway openings for skyline 0..2, drawn over the land colour. */
const DOORS = [
  'M60 150 V132 Q70 122 80 132 V150 Z M265 150 V128 Q275 116 285 128 V150 Z',
  'M185 150 V118 Q200 100 215 118 V150 Z',
  'M50 150 V134 Q60 124 70 134 V150 Z M190 150 V130 Q200 120 210 130 V150 Z',
] as const;

/**
 * Flat illustration used in place of a photo: sky, a sun and a palace-arch skyline. Colours and
 * layout are picked from the illustration tones by hashing `seed` (the companion id), so each
 * companion keeps the same cover. When `photoUri` is given the photo is shown instead.
 */
export function IllustratedCover({
  seed,
  height = 160,
  photoUri,
  style,
  children,
}: {
  seed: string;
  height?: number;
  photoUri?: string | null;
  style?: StyleProp<ViewStyle>;
  /** Overlays (badges, buttons), positioned by the caller. */
  children?: ReactNode;
}) {
  const h = hashString(seed || 'companion');
  const tone = coverTones[h % coverTones.length] ?? coverTones[0];
  const skyline = (h >>> 3) % SKYLINES.length;
  const sunX = 250 + ((h >>> 6) % 4) * 30;
  const sunY = 58 + ((h >>> 9) % 3) * 8;

  return (
    <View style={[{ height, backgroundColor: tone.sky, overflow: 'hidden' }, style]} aria-hidden>
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 200"
          preserveAspectRatio="xMidYMax slice"
          style={StyleSheet.absoluteFill}
        >
          <Rect x="0" y="0" width="400" height="200" fill={tone.sky} />
          <Circle cx={sunX} cy={sunY} r="52" fill={tone.sun} opacity={0.35} />
          <Circle cx={sunX} cy={sunY} r="34" fill={tone.sun} />
          <Path d={SKYLINES[skyline] ?? SKYLINES[0]} fill={tone.land} />
          <Path d={DOORS[skyline] ?? DOORS[0]} fill={tone.sky} opacity={0.45} />
          <Rect x="0" y="150" width="400" height="50" fill={tone.land} />
        </Svg>
      )}
      {children}
    </View>
  );
}
