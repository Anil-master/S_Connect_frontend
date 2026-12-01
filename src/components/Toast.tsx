/**
 * One consistent toast for every message, including backend ErrorBody messages.
 * `toast.*` can be called from anywhere (React Query handlers, plain functions); <ToastHost/>
 * renders the current one at the top of the screen.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, errorMessage } from '@/api/errors';
import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

type ToastKind = 'error' | 'success' | 'info';
type ToastItem = { id: number; kind: ToastKind; message: string; detail?: string };

let current: ToastItem | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function show(kind: ToastKind, message: string, detail?: string) {
  current = { id: nextId++, kind, message, detail };
  emit();
}

export const toast = {
  success: (message: string) => show('success', message),
  info: (message: string) => show('info', message),
  error: (message: string, detail?: string) => show('error', message, detail),
  /** Show an error from an API call: backend message, plus its code for support. */
  fromError(error: unknown) {
    if (error instanceof ApiError) {
      show('error', error.message, error.code);
    } else {
      show('error', errorMessage(error));
    }
  },
  dismiss() {
    current = null;
    emit();
  },
  /** For tests. */
  peek: () => current,
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function ToastHost() {
  const item = useSyncExternalStore(subscribe, () => current);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!item) return;
    const timer = setTimeout(() => toast.dismiss(), item.kind === 'error' ? 6000 : 3500);
    return () => clearTimeout(timer);
  }, [item]);

  if (!item) return null;
  const { colors, spacing, radii } = theme;
  const tone =
    item.kind === 'error'
      ? { bg: colors.dangerMuted, fg: colors.danger }
      : item.kind === 'success'
        ? { bg: colors.successMuted, fg: colors.success }
        : { bg: colors.ink, fg: colors.textOnInk };

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + spacing.sm }]}>
      <Pressable
        accessibilityRole="alert"
        accessibilityLabel={item.message}
        accessibilityHint="Tap to dismiss"
        onPress={toast.dismiss}
        style={{
          backgroundColor: tone.bg,
          borderColor: tone.fg,
          borderWidth: StyleSheet.hairlineWidth,
          borderRadius: radii.md,
          ...theme.shadows.card,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.lg,
          marginHorizontal: spacing.lg,
          maxWidth: 560,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <AppText variant="strong" style={{ color: tone.fg }}>
          {item.message}
        </AppText>
        {item.detail ? (
          <AppText variant="caption" style={{ color: tone.fg, opacity: 0.8 }}>
            {item.detail}
          </AppText>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, zIndex: 1000, alignItems: 'center' },
});
