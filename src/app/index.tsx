import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useVerification } from '@/api/hooks';
import { useSession } from '@/auth/session';
import { useTheme } from '@/theme/theme';

/**
 * Entry: signed out -> welcome; last mode companion (and the companion role) -> companion
 * requests; signed in but not verified as a customer -> verification; else discover.
 */
export default function Index() {
  const { state } = useSession();
  const signedIn = state.status === 'signedIn';
  const companionMode = signedIn && state.mode === 'companion';
  const verification = useVerification(signedIn && !companionMode);
  const { colors } = useTheme();

  if (!signedIn) return <Redirect href="/welcome" />;
  if (companionMode) return <Redirect href="/companion/requests" />;
  if (verification.isPending) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (verification.data?.status !== 'VERIFIED') return <Redirect href="/verification" />;
  return <Redirect href="/discover" />;
}
