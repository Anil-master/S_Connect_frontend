import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { View } from 'react-native';

import { useDevVerifyCustomer, useStartVerification, useVerification } from '@/api/hooks';
import { useSignedInUser } from '@/auth/session';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { StatusPill } from '@/components/StatusPill';
import { toast } from '@/components/Toast';
import { SHOW_DEV_TOOLS } from '@/lib/config';
import { verificationCopy } from '@/lib/verification';
import { useTheme } from '@/theme/theme';

const WHY = [
  'Companions meet you in person, so everyone on the platform is a verified adult (18+).',
  'You will be asked for a government ID and a quick selfie. It takes about 2 minutes.',
  'Your documents go to our verification partner. Companions never see them.',
];

export default function VerificationScreen() {
  const { spacing } = useTheme();
  const { userId } = useSignedInUser();
  const verification = useVerification();
  const start = useStartVerification();
  const devVerify = useDevVerifyCustomer();
  const status = verification.data?.status;
  const copy = verificationCopy(status);
  const canStart = status === 'NOT_STARTED';

  const onStart = async () => {
    await start.mutateAsync();
    // The KYC provider's UI (SDK / web flow) plugs in here once the vendor is chosen.
    toast.info('Verification started. We will let you know when it is done.');
  };

  const onDevVerify = async () => {
    const r = await devVerify.mutateAsync(userId);
    toast.success(`Dev: status is now ${r.customer_verification}`);
  };

  const done = status === 'VERIFIED';

  return (
    <Screen
      refreshing={verification.isRefetching}
      onRefresh={() => verification.refetch()}
      footer={
        <>
          {done ? (
            <Button title="Find companions" onPress={() => router.replace('/discover')} />
          ) : (
            <>
              <Button
                title={canStart ? 'Start verification' : 'Check status again'}
                loading={start.isPending || verification.isFetching}
                onPress={canStart ? onStart : () => verification.refetch()}
                disabled={status === 'REJECTED'}
              />
              <Button
                title="Browse first"
                variant="secondary"
                onPress={() => router.replace('/discover')}
              />
            </>
          )}
          {SHOW_DEV_TOOLS && !done ? (
            <Button
              title="Dev: mark verified"
              variant="dev"
              compact
              loading={devVerify.isPending}
              onPress={onDevVerify}
            />
          ) : null}
        </>
      }
    >
      <View style={{ gap: spacing.sm }}>
        <AppText variant="display" accessibilityRole="header">
          Verify your identity
        </AppText>
        {status ? <StatusPill label={copy.label} tone={copy.tone} /> : null}
        <AppText color="textSecondary">{copy.help}</AppText>
      </View>
      <View style={{ gap: spacing.md }}>
        <AppText variant="title">Why we ask</AppText>
        {WHY.map((line) => (
          <View key={line} style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ paddingTop: 3 }}>
              <Icon icon={Check} size={18} color="success" strokeWidth={2.6} />
            </View>
            <AppText style={{ flex: 1 }}>{line}</AppText>
          </View>
        ))}
      </View>
      <Banner tone="info" title="You can look around first">
        Browse companions and their activities now. Requesting a booking unlocks once you are
        verified.
      </Banner>
    </Screen>
  );
}
