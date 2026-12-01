import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PhoneForm } from '@/components/PhoneForm';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/theme/theme';

export default function PhoneScreen() {
  const { spacing } = useTheme();
  return (
    <Screen edges={['bottom']}>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="display" accessibilityRole="header">
          Sign in
        </AppText>
        <AppText color="textSecondary">We will text you a 6-digit code to sign in.</AppText>
      </View>
      <PhoneForm autoFocus />
    </Screen>
  );
}
