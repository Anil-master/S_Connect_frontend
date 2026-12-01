import { CircleAlert, CircleCheck, Info, ShieldAlert, Sparkle } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { StatusTone } from '@/lib/bookingStatus';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { toneColors } from './Chip';
import { Icon } from './Icon';

const ICON = {
  info: Info,
  warning: CircleAlert,
  success: CircleCheck,
  danger: ShieldAlert,
  accent: Sparkle,
} as const;

export function Banner({
  title,
  children,
  tone = 'info',
}: {
  title?: string;
  children?: ReactNode;
  tone?: Exclude<StatusTone, 'neutral'>;
}) {
  const { colors, radii, spacing } = useTheme();
  const { bg, fg } = toneColors(colors, tone);
  const text = tone === 'accent' || tone === 'info' ? colors.ink : fg;
  return (
    <View
      accessibilityRole="summary"
      style={{
        backgroundColor: bg,
        borderRadius: radii.md,
        padding: spacing.md + 2,
        flexDirection: 'row',
        gap: spacing.md,
        alignItems: 'flex-start',
      }}
    >
      <View style={{ paddingTop: 1 }}>
        <Icon icon={ICON[tone]} size={20} tint={tone === 'accent' ? colors.primary : fg} />
      </View>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        {title ? (
          <AppText variant="strong" style={{ color: text }}>
            {title}
          </AppText>
        ) : null}
        {typeof children === 'string' ? (
          <AppText variant="small" style={{ color: text, lineHeight: 19 }}>
            {children}
          </AppText>
        ) : (
          children
        )}
      </View>
    </View>
  );
}
