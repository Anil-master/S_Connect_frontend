import { View } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

/**
 * Navy ticket that shows the 4-digit start code in cream boxes, with a dashed tear line and the
 * "show in person only" note underneath.
 */
export function CodeTicket({
  code,
  title = 'Your start code',
  note,
}: {
  code: string;
  title?: string;
  note: string;
}) {
  const { colors, radii, spacing, shadows } = useTheme();
  const digits = code.split('');
  return (
    <View
      accessible
      accessibilityLabel={`${title}: ${digits.join(' ')}. ${note}`}
      style={[
        {
          backgroundColor: colors.ink,
          borderRadius: radii.cardLg,
          padding: spacing.xl + 2,
          gap: spacing.lg,
          overflow: 'hidden',
        },
        shadows.card,
      ]}
    >
      {/* Decorative sun in the corner. */}
      <View
        style={{
          position: 'absolute',
          top: -50,
          right: -40,
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: colors.primary,
          opacity: 0.18,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: -30,
          right: -20,
          width: 100,
          height: 100,
          borderRadius: 50,
          backgroundColor: colors.primary,
          opacity: 0.85,
        }}
      />
      <AppText variant="eyebrow" style={{ color: colors.saffron }}>
        {title}
      </AppText>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        {digits.map((d, i) => (
          <View
            key={i}
            style={{
              width: 64,
              height: 76,
              borderRadius: radii.md,
              backgroundColor: colors.background,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppText
              maxFontSizeMultiplier={1}
              style={{ fontSize: 40, lineHeight: 48, fontWeight: '800', color: colors.ink }}
            >
              {d}
            </AppText>
          </View>
        ))}
      </View>
      <View
        style={{
          borderTopWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: colors.textMuted,
        }}
      />
      <AppText style={{ color: colors.textOnInk }}>{note}</AppText>
    </View>
  );
}
