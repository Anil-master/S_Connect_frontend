import { Pressable, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/theme';

type Props = Omit<ViewProps, 'style'> & {
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  /** No inner padding (for cards with a full-bleed cover). */
  flush?: boolean;
  /** Flat cards sit inside other surfaces and drop the shadow. */
  flat?: boolean;
};

/** White rounded card with the soft navy shadow. */
export function Card({
  style,
  onPress,
  children,
  accessibilityLabel,
  flush,
  flat,
  ...rest
}: Props) {
  const { colors, radii, spacing, shadows } = useTheme();
  const cardStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: flush ? 0 : spacing.lg + 2,
    gap: spacing.sm,
    overflow: flush ? 'hidden' : 'visible',
    ...(flat ? { borderWidth: 1, borderColor: colors.border } : shadows.card),
  };
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [cardStyle, { transform: [{ scale: pressed ? 0.99 : 1 }] }, style]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View {...rest} style={[cardStyle, style]}>
      {children}
    </View>
  );
}
