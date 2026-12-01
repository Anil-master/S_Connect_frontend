import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';

/**
 * Navy header with a rounded bottom and a decorative sun in the top-right corner. `sun="saffron"`
 * is the sign-in look; the default coral sun is used inside the app.
 */
export function HeroHeader({
  children,
  sun = 'coral',
  rounded = true,
  style,
  footer,
}: {
  children: ReactNode;
  sun?: 'coral' | 'saffron';
  rounded?: boolean;
  style?: ViewStyle;
  /** Drawn at the very bottom, edge to edge (e.g. a skyline). */
  footer?: ReactNode;
}) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const sunColor = sun === 'saffron' ? colors.saffron : colors.primary;
  const halo = sun === 'saffron' ? 200 : 260;
  const disc = sun === 'saffron' ? 124 : 170;
  return (
    <View
      style={[
        {
          backgroundColor: colors.ink,
          paddingTop: insets.top + spacing.xl,
          paddingHorizontal: spacing.xl,
          paddingBottom: footer ? 0 : spacing.xl + 4,
          borderBottomLeftRadius: rounded ? 32 : 0,
          borderBottomRightRadius: rounded ? 32 : 0,
          overflow: 'hidden',
          gap: spacing.lg,
        },
        style,
      ]}
    >
      <View
        aria-hidden
        style={{
          position: 'absolute',
          top: insets.top + (sun === 'saffron' ? 30 : -110),
          right: sun === 'saffron' ? -40 : -100,
        }}
      >
        <View
          style={{
            width: halo,
            height: halo,
            borderRadius: halo / 2,
            backgroundColor: sun === 'saffron' ? colors.textSecondary : colors.primary,
            opacity: sun === 'saffron' ? 0.55 : 0.22,
          }}
        />
        <View
          style={{
            position: 'absolute',
            top: (halo - disc) / 2,
            left: (halo - disc) / 2,
            width: disc,
            height: disc,
            borderRadius: disc / 2,
            backgroundColor: sunColor,
            opacity: sun === 'saffron' ? 1 : 0.9,
          }}
        />
      </View>
      {children}
      {footer}
    </View>
  );
}
