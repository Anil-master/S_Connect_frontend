import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { fonts, sansFamily } from '@/theme/tokens';
import { useTheme, type ColorName, type TypographyVariant } from '@/theme/theme';

type Props = TextProps & { variant?: TypographyVariant; color?: ColorName };

/**
 * All text in the app. Custom fonts ship one file per weight, so a `fontWeight` in `style` is
 * turned into the matching Plus Jakarta Sans family (Fraunces variants keep their family).
 */
export function AppText({ variant = 'body', color = 'text', style, ...rest }: Props) {
  const theme = useTheme();
  const base = theme.typography[variant] as TextStyle;
  const override = StyleSheet.flatten(style) ?? {};
  const family =
    override.fontFamily ??
    (base.fontFamily === fonts.display
      ? fonts.display
      : sansFamily(override.fontWeight ?? base.fontWeight));
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[base, { color: theme.colors[color] }, override, { fontFamily: family }]}
    />
  );
}
