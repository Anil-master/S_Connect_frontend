import { View } from 'react-native';

import { avatarTones, hashString } from '@/theme/tokens';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

/**
 * Initials tile. Its colour is stable per person (hash of `seed`, defaulting to the name).
 * `ring` adds a white frame for tiles that sit on top of a cover illustration.
 */
export function Avatar({
  name,
  seed,
  size = 56,
  ring,
}: {
  name: string;
  seed?: string;
  size?: number;
  ring?: boolean;
}) {
  const { colors } = useTheme();
  const bg = avatarTones[hashString(seed ?? name) % avatarTones.length] ?? avatarTones[0];
  const radius = Math.round(size * 0.3);
  const frame = ring ? Math.max(4, Math.round(size * 0.09)) : 0;
  return (
    <View
      aria-hidden
      style={{
        padding: frame,
        borderRadius: radius + frame,
        backgroundColor: ring ? colors.surface : 'transparent',
        alignSelf: 'flex-start',
      }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppText
          maxFontSizeMultiplier={1}
          style={{
            color: colors.textOnAccent,
            fontSize: Math.round(size * 0.42),
            lineHeight: Math.round(size * 0.52),
            fontWeight: '800',
          }}
        >
          {initialsOf(name) || '·'}
        </AppText>
      </View>
    </View>
  );
}
