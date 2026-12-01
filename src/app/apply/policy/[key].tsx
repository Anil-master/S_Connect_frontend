import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAcceptConsent, useApplication, useCompanionRules } from '@/api/companionHooks';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { missingConsents } from '@/lib/applicationWizard';
import { useTheme } from '@/theme/theme';

/** One companion policy, read and accepted on its own (POST consents with just this key). */
export default function PolicyScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { colors, spacing } = useTheme();
  const navigation = useNavigation();
  const rules = useCompanionRules();
  const app = useApplication();
  const accept = useAcceptConsent();
  const policy = rules.data?.consents.find((c) => c.key === key);

  useEffect(() => {
    if (policy) navigation.setOptions({ title: policy.title });
  }, [navigation, policy]);

  if (rules.isPending || app.isPending) {
    return <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxl }} />;
  }
  if (!policy) return <EmptyState title="Policy not found" />;
  const accepted = app.data ? !missingConsents(app.data.missing).includes(policy.key) : false;

  return (
    <Screen
      footer={
        accepted ? (
          <Button title="Done" variant="secondary" onPress={() => router.back()} />
        ) : (
          <Button
            title="I have read and accept"
            loading={accept.isPending}
            onPress={async () => {
              const ok = await accept
                .mutateAsync(policy.key)
                .then(() => true)
                .catch(() => false);
              if (ok) {
                toast.success(`${policy.title} accepted`);
                router.back();
              }
            }}
          />
        )
      }
    >
      <AppText variant="displaySm" accessibilityRole="header">
        {policy.title}
      </AppText>
      <AppText variant="caption" color="textMuted">
        Version {policy.version}
      </AppText>
      <Card>
        {policy.points.map((p) => (
          <View key={p} style={{ flexDirection: 'row', gap: spacing.sm }}>
            <AppText color="accent">•</AppText>
            <AppText style={{ flex: 1 }}>{p}</AppText>
          </View>
        ))}
      </Card>
      <AppText variant="caption" color="textMuted">
        This is a plain-language summary. Accepting records this version and the date on your
        application.
      </AppText>
      {accepted ? (
        <Banner tone="success" title="Accepted">
          You have accepted this version.
        </Banner>
      ) : null}
    </Screen>
  );
}
