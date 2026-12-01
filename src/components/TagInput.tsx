import { useState } from 'react';
import { X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';
import { TextField } from './TextField';

/** Free-text list (languages, interests): type, Add, tap a chip to remove it. */
export function TagInput({
  label,
  values,
  onChange,
  placeholder,
  error,
  hint,
  max = 10,
  maxLength = 40,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  max?: number;
  maxLength?: number;
}) {
  const { colors, radii, spacing } = useTheme();
  const [draft, setDraft] = useState('');
  const add = () => {
    const parts = draft
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    const next = [...values];
    for (const p of parts) {
      if (next.length >= max) break;
      if (!next.some((v) => v.toLowerCase() === p.toLowerCase())) next.push(p);
    }
    onChange(next);
    setDraft('');
  };
  return (
    <View style={{ gap: spacing.sm }}>
      <TextField
        label={label}
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={add}
        placeholder={placeholder}
        maxLength={maxLength}
        returnKeyType="done"
        error={error}
        hint={hint ?? `Up to ${max}. Separate several with commas.`}
      />
      <Button
        compact
        variant="secondary"
        title={`Add ${label.toLowerCase()}`}
        onPress={add}
        disabled={!draft.trim() || values.length >= max}
        style={{ alignSelf: 'flex-start' }}
      />
      {values.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {values.map((v) => (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${v}`}
              onPress={() => onChange(values.filter((x) => x !== v))}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs,
                minHeight: 44,
                paddingHorizontal: spacing.md,
                borderRadius: radii.pill,
                backgroundColor: colors.accentMuted,
              }}
            >
              <AppText variant="strong" color="ink">
                {v}
              </AppText>
              <Icon icon={X} size={16} color="primary" />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
