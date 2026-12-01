import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: ViewStyle;
  footer?: ReactNode;
  /** Drawn above the scroll content, edge to edge (cover, hero). Scrolls with the content. */
  header?: ReactNode;
};

/** Cream page with safe areas, optional scroll, pull-to-refresh and a sticky white footer. */
export function Screen({
  children,
  scroll = true,
  edges = ['bottom'],
  refreshing,
  onRefresh,
  contentStyle,
  footer,
  header,
}: Props) {
  const { colors, spacing, shadows } = useTheme();
  const inner = [
    {
      padding: spacing.xl,
      gap: spacing.lg,
      maxWidth: 720,
      width: '100%' as const,
      alignSelf: 'center' as const,
    },
    contentStyle,
  ];
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: colors.background }}>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={header ? { flexGrow: 1 } : inner}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={!!refreshing}
                onRefresh={onRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            ) : undefined
          }
        >
          {header ? (
            <>
              {header}
              <View style={inner}>{children}</View>
            </>
          ) : (
            children
          )}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
      {footer ? (
        <View
          style={[
            {
              paddingHorizontal: spacing.xl,
              paddingTop: spacing.lg,
              paddingBottom: spacing.lg,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              backgroundColor: colors.surface,
              gap: spacing.md,
            },
            shadows.card,
          ]}
        >
          <View style={{ maxWidth: 720, width: '100%', alignSelf: 'center', gap: spacing.md }}>
            {footer}
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
