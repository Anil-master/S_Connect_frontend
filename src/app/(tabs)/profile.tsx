import { router, useFocusEffect } from 'expo-router';
import { ArrowRight, LogOut, Phone, ShieldCheck } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useVerification } from '@/api/hooks';
import { useSession, useSignedInUser } from '@/auth/session';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CategoryIcon } from '@/components/CategoryIcon';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { StatusPill } from '@/components/StatusPill';
import { API_URL, SHOW_DEV_TOOLS } from '@/lib/config';
import { verificationCopy } from '@/lib/verification';
import { useTheme } from '@/theme/theme';

export default function ProfileTab() {
  const { colors, spacing } = useTheme();
  const { phone, isCompanion } = useSignedInUser();
  const { signOut, setMode, reloadRoles } = useSession();
  // Tokens are refreshed in the background; pick up a newly granted companion role.
  useFocusEffect(
    useCallback(() => {
      void reloadRoles();
    }, [reloadRoles]),
  );
  const verification = useVerification();
  const copy = verificationCopy(verification.data?.status);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <Screen refreshing={verification.isRefetching} onRefresh={() => verification.refetch()}>
      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.ink,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon icon={Phone} size={22} tint={colors.textOnAccent} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="small" color="textMuted">
              Signed in as
            </AppText>
            <AppText variant="subheading">{phone}</AppText>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Icon icon={ShieldCheck} size={20} color="textMuted" />
          <AppText color="textSecondary" style={{ flex: 1 }}>
            Identity
          </AppText>
          <StatusPill label={copy.label} tone={copy.tone} />
        </View>
        {verification.data?.status !== 'VERIFIED' ? (
          <Button
            title="Verify now"
            variant="navy"
            iconRight={ArrowRight}
            onPress={() => router.push('/verification')}
          />
        ) : null}
      </Card>

      <Card style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <CategoryIcon slug="city_tour" size={48} />
          <AppText variant="title" style={{ flex: 1 }}>
            Companion
          </AppText>
        </View>
        {isCompanion ? (
          <>
            <AppText color="textSecondary">
              Answer requests, manage your calendar and listings, and see your earnings.
            </AppText>
            <Button
              title="Switch to companion mode"
              onPress={async () => {
                await setMode('companion');
                router.replace('/companion/requests');
              }}
            />
          </>
        ) : (
          <>
            <AppText color="textSecondary">
              Offer platonic company for activities you enjoy, like coffee, walks or museums. If you
              have already applied, this shows your application.
            </AppText>
            <Button
              title="Become a companion"
              variant="secondary"
              onPress={() => router.push('/apply')}
            />
          </>
        )}
      </Card>
      <Button title="Log out" variant="danger" icon={LogOut} onPress={() => setConfirm(true)} />
      {SHOW_DEV_TOOLS ? (
        <AppText variant="small" color="textMuted">
          Dev tools on · API {API_URL}
        </AppText>
      ) : null}
      <ConfirmSheet
        visible={confirm}
        title="Log out?"
        confirmLabel="Log out"
        danger
        loading={busy}
        onClose={() => setConfirm(false)}
        onConfirm={async () => {
          setBusy(true);
          await signOut();
          setBusy(false);
          setConfirm(false);
        }}
      >
        You will need a new SMS code to sign in again.
      </ConfirmSheet>
    </Screen>
  );
}
