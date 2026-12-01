import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

/** − value + control for small whole numbers (limits come from the backend rules). */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <StepButton
        icon={Minus}
        label={`Decrease ${label}`}
        disabled={value <= min}
        onPress={() => onChange(Math.max(min, value - 1))}
      />
      <AppText
        variant="title"
        accessibilityLabel={`${label}: ${value}`}
        style={{ minWidth: 36, textAlign: 'center', fontSize: 22 }}
      >
        {value}
      </AppText>
      <StepButton
        icon={Plus}
        label={`Increase ${label}`}
        disabled={value >= max}
        onPress={() => onChange(Math.min(max, value + 1))}
      />
    </View>
  );
}

function StepButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors, radii } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 48,
        height: 48,
        borderRadius: radii.md,
        borderWidth: 1.5,
        borderColor: colors.borderStrong,
        backgroundColor: pressed ? colors.background : colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : 1,
      })}
    >
      <Icon icon={icon} size={20} color="ink" />
    </Pressable>
  );
}
