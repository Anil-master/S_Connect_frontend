import { Platform, type ColorValue } from 'react-native';

import { fonts } from '@/theme/tokens';
import type { Theme } from '@/theme/theme';

import { Icon, type LucideIcon } from './Icon';

/** Tab icon renderer: `tabBarIcon: tabIcon(Sparkle)`. */
export function tabIcon(icon: LucideIcon) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Icon icon={icon} tint={String(color)} size={26} strokeWidth={focused ? 2.4 : 2} />;
  }
  return TabIcon;
}

/** Shared tab bar look for the customer and companion tab bars. */
export function tabScreenOptions({ colors }: Theme) {
  return {
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.ink,
    headerTitleStyle: { fontFamily: fonts.display, fontSize: 24, color: colors.ink },
    headerTitleAlign: 'left' as const,
    headerShadowVisible: false,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textMuted,
    tabBarStyle: {
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      borderTopWidth: 1,
      ...(Platform.OS === 'web'
        ? { height: 76, paddingTop: 8, paddingBottom: 10 }
        : { paddingTop: 6 }),
    },
    tabBarLabelStyle: { fontSize: 13, lineHeight: 17, fontFamily: fonts.bold, marginTop: 2 },
    tabBarBadgeStyle: { backgroundColor: colors.primary, color: colors.textOnAccent },
    sceneStyle: { backgroundColor: colors.background },
  };
}
