/**
 * Design tokens. This is the ONLY place colour, type, radius and shadow values are written down;
 * components and screens read them through `useTheme()` (or import them from here).
 *
 * Palette: cream background, navy ink, one coral accent. Saffron is for highlights on navy only.
 * Illustration tones are for drawings (covers, category icons, avatar tiles), never for text.
 */

export const palette = {
  cream: '#FFF8F0',
  white: '#FFFFFF',
  ink: '#14213D',
  textSecondary: '#3D4250',
  textMuted: '#5B5F6B',
  border: '#F0E6DA',
  borderStrong: '#E4DDD3',
  coral: '#D23F25',
  coralPressed: '#A8301B',
  coralSoft: '#FFE9D6',
  saffron: '#FFB547',
  success: '#1F7A4D',
  successSoft: '#DFF3E7',
  danger: '#B42318',
  dangerSoft: '#FFF1EE',
  peach: '#FFE2C7',
  terracotta: '#F08A5D',
  blue: '#5B7BB8',
  sky: '#DCE6F7',
} as const;

/**
 * Semantic colours. The older names (accent, warning, info, ...) are kept so every screen keeps
 * working; each one points at a token above.
 */
export const colors = {
  background: palette.cream,
  surface: palette.white,
  surfaceMuted: palette.border,
  border: palette.border,
  borderStrong: palette.borderStrong,

  ink: palette.ink,
  text: palette.ink,
  textSecondary: palette.textSecondary,
  textMuted: palette.textMuted,
  textOnAccent: palette.white,
  textOnInk: palette.cream,

  primary: palette.coral,
  primaryPressed: palette.coralPressed,
  primarySoft: palette.coralSoft,
  accent: palette.coral,
  accentMuted: palette.coralSoft,

  saffron: palette.saffron,

  success: palette.success,
  successMuted: palette.successSoft,
  danger: palette.danger,
  dangerMuted: palette.dangerSoft,
  /** "Needs attention" (deadlines, pending): deep coral on soft coral. */
  warning: palette.coralPressed,
  warningMuted: palette.coralSoft,
  /** Neutral information: navy on pale sky. */
  info: palette.ink,
  infoMuted: palette.sky,

  peach: palette.peach,
  terracotta: palette.terracotta,
  blue: palette.blue,
  sky: palette.sky,

  overlay: 'rgba(20, 33, 61, 0.45)',
  /** Raised panel on navy (white at 8%). */
  inkRaised: 'rgba(255, 255, 255, 0.08)',
  /** Pill on navy (white at 12%). */
  inkPill: 'rgba(255, 255, 255, 0.12)',
} as const;

export type ColorName = keyof typeof colors;
export type Colors = typeof colors;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 32 } as const;

export const radii = {
  sm: 10,
  md: 16, // buttons, inputs
  tile: 20, // hero tiles, category tiles
  card: 22,
  cardLg: 24,
  sheet: 28,
  pill: 999,
} as const;

/** Minimum size for anything tappable. */
export const touchTarget = 44;

export const shadows = {
  card: { boxShadow: '0px 10px 28px rgba(20, 33, 61, 0.10)' },
  primary: { boxShadow: '0px 10px 24px rgba(210, 63, 37, 0.32)' },
  none: { boxShadow: 'none' },
} as const;

/** Font family names as registered with expo-font in the root layout. */
export const fonts = {
  display: 'Fraunces_700Bold',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

/** Plus Jakarta Sans family for a numeric/keyword font weight (custom fonts ignore fontWeight). */
export function sansFamily(weight: string | number | undefined): string {
  const w = weight === 'bold' ? 700 : weight === 'normal' || weight == null ? 400 : Number(weight);
  if (w >= 800) return fonts.extrabold;
  if (w >= 700) return fonts.bold;
  if (w >= 600) return fonts.semibold;
  if (w >= 500) return fonts.medium;
  return fonts.regular;
}

/**
 * Type scale. display = Fraunces screen titles and names; everything else is Plus Jakarta Sans.
 * `fontWeight` is kept for the platform fallback while fonts load; AppText maps it to a family.
 */
export const typography = {
  display: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, fontWeight: '700' },
  displaySm: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title: { fontFamily: fonts.extrabold, fontSize: 19, lineHeight: 25, fontWeight: '800' },
  heading: { fontFamily: fonts.extrabold, fontSize: 19, lineHeight: 25, fontWeight: '800' },
  subheading: { fontFamily: fonts.extrabold, fontSize: 17, lineHeight: 23, fontWeight: '800' },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, fontWeight: '400' },
  strong: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, fontWeight: '700' },
  small: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  label: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, fontWeight: '700' },
  eyebrow: {
    fontFamily: fonts.extrabold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  button: { fontFamily: fonts.extrabold, fontSize: 16, lineHeight: 20, fontWeight: '800' },
} as const;
export type TypographyVariant = keyof typeof typography;

/** Illustration colourways, picked per companion by hashing their id. */
export const coverTones = [
  { sky: palette.peach, land: palette.terracotta, sun: palette.white },
  { sky: palette.sky, land: palette.blue, sun: palette.white },
  { sky: palette.peach, land: palette.blue, sun: palette.white },
  { sky: palette.sky, land: palette.terracotta, sun: palette.white },
] as const;

/** Initials-tile colours (white text on each passes 3:1 for large bold text). */
export const avatarTones = [palette.coral, palette.ink, palette.blue, palette.terracotta] as const;

/** Small, stable string hash (FNV-1a) for picking colours per id. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
