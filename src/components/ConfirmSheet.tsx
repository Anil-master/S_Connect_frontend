/**
 * Cross-platform confirmation dialog (Alert.alert does not work on web), with an optional
 * reason field validated by zod.
 */
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { z } from 'zod';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { TextField } from './TextField';

type ReasonConfig = { label: string; required: boolean; min?: number; max: number; hint?: string };

type Props = {
  visible: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  reason?: ReasonConfig;
  loading?: boolean;
  onConfirm: (reason: string | undefined) => void;
  onClose: () => void;
};

function reasonSchema(cfg?: ReasonConfig) {
  if (!cfg) return z.object({ reason: z.string().optional() });
  let s = z.string().trim().max(cfg.max, `At most ${cfg.max} characters`);
  if (cfg.required) s = s.min(cfg.min ?? 1, `Please write at least ${cfg.min ?? 1} characters`);
  return z.object({ reason: s });
}

export function ConfirmSheet({
  visible,
  title,
  children,
  confirmLabel,
  danger,
  reason,
  loading,
  onConfirm,
  onClose,
}: Props) {
  const { colors, radii, spacing } = useTheme();
  const form = useForm<{ reason?: string }>({
    resolver: zodResolver(reasonSchema(reason)),
    defaultValues: { reason: '' },
  });
  useEffect(() => {
    if (visible) form.reset({ reason: '' });
  }, [visible, form]);

  const submit = form.handleSubmit((v) => onConfirm(v.reason?.trim() || undefined));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close dialog" />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: radii.sheet,
            borderTopRightRadius: radii.sheet,
            padding: spacing.xl + 4,
            paddingTop: spacing.md,
            gap: spacing.md,
            maxWidth: 720,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 40,
              height: 5,
              borderRadius: radii.pill,
              backgroundColor: colors.borderStrong,
              marginBottom: spacing.sm,
            }}
          />
          <AppText
            variant="displaySm"
            style={{ fontSize: 24, lineHeight: 30 }}
            accessibilityRole="header"
          >
            {title}
          </AppText>
          {typeof children === 'string' ? (
            <AppText color="textMuted">{children}</AppText>
          ) : (
            children
          )}
          {reason ? (
            <Controller
              control={form.control}
              name="reason"
              render={({ field, fieldState }) => (
                <TextField
                  label={reason.label + (reason.required ? '' : ' (optional)')}
                  value={field.value ?? ''}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  multiline
                  maxLength={reason.max}
                  hint={reason.hint}
                  error={fieldState.error?.message}
                  style={{ minHeight: 88, textAlignVertical: 'top' }}
                />
              )}
            />
          ) : null}
          <Button
            title={confirmLabel}
            variant={danger ? 'danger' : 'primary'}
            loading={loading}
            onPress={submit}
          />
          <Button title="Go back" variant="secondary" onPress={onClose} disabled={loading} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
