/**
 * Theme access. The app has one light, cream-and-navy look (see tokens.ts); `useTheme()` keeps
 * the same shape it always had so every component reads tokens the same way.
 */
import {
  colors,
  fonts,
  radii,
  shadows,
  spacing,
  touchTarget,
  typography,
  type ColorName,
  type Colors,
  type TypographyVariant,
} from './tokens';

export type { ColorName, Colors, TypographyVariant };

export type Theme = {
  scheme: 'light';
  colors: Colors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  shadows: typeof shadows;
  fonts: typeof fonts;
  touchTarget: number;
};

const theme: Theme = {
  scheme: 'light',
  colors,
  spacing,
  radii,
  typography,
  shadows,
  fonts,
  touchTarget,
};

export function makeTheme(): Theme {
  return theme;
}

export function useTheme(): Theme {
  return theme;
}
