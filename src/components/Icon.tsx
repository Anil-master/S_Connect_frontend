import type { LucideIcon } from 'lucide-react-native';

import { useTheme, type ColorName } from '@/theme/theme';

export type { LucideIcon };

/** A lucide line icon at the app's stroke weight. Decorative unless given a label. */
export function Icon({
  icon: Glyph,
  size = 20,
  color = 'text',
  tint,
  strokeWidth = 2.2,
  label,
}: {
  icon: LucideIcon;
  size?: number;
  color?: ColorName;
  /** Raw colour, for icons drawn on tinted surfaces (tab bar tint). */
  tint?: string;
  strokeWidth?: number;
  label?: string;
}) {
  const { colors } = useTheme();
  return (
    <Glyph
      size={size}
      color={tint ?? colors[color]}
      strokeWidth={strokeWidth}
      {...(label ? { accessibilityLabel: label } : null)}
    />
  );
}
