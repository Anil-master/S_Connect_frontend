import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useApplication } from '@/api/companionHooks';
import { useSession } from '@/auth/session';
import { COMPANION_ROLE } from '@/auth/jwt';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Tag } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import { firstIncompleteStep, STATUS_COPY } from '@/lib/applicationWizard';
import { useTheme } from '@/theme/theme';

/** Application outcome: SUBMITTED / MORE_INFO_REQUIRED / REJECTED / APPROVED (and later states). */
export default function ApplicationStatus() {
  const { colors, spacing } = useTheme();
  const app = useApplication();
  const { refetch } = app;
  const { reloadRoles, setMode } = useSession();
  const [switching, setSwitching] = useState(false);
  // A reviewer may decide while the screen is open: check again whenever it is shown.
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  if (app.isPending) {
    return <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxl }} />;
  }
  if (!app.data) {
    return (
      <EmptyState
        title="Could not load your application"
        action={<Button title="Try again" onPress={() => void refetch()} />}
      />
    );
  }
  const a = app.data;
  if (a.approval_status === 'DRAFT') return <Redirect href="/apply" />;
  const copy = STATUS_COPY[a.approval_status];

  const switchToCompanion = async () => {
    setSwitching(true);
    try {
      // The companion role is added on approval; it reaches the app in a newly issued token.
      const roles = await reloadRoles({ refresh: true });
      if (!roles.includes(COMPANION_ROLE)) {
        toast.info('Your approval is still being set up. Pull to refresh in a moment.');
        return;
      }
      await setMode('companion');
      router.replace('/companion/requests');
    } finally {
      setSwitching(false);
    }
  };

  return (
    <Screen refreshing={app.isRefetching} onRefresh={() => void refetch()}>
      <View style={{ gap: spacing.sm }}>
        <Tag label={copy.label} tone={copy.tone} />
        <AppText variant="displaySm" accessibilityRole="header">
          {TITLE[a.approval_status]}
        </AppText>
        <AppText color="textMuted">{BODY[a.approval_status]}</AppText>
      </View>

      {a.review_notes && a.approval_status !== 'SUBMITTED' ? (
        <Banner
          tone={a.approval_status === 'APPROVED' ? 'success' : 'warning'}
          title="Message from our review team"
        >
          {a.review_notes}
        </Banner>
      ) : null}

      {a.approval_status === 'MORE_INFO_REQUIRED' ? (
        <Button
          title="Update my application"
          onPress={() =>
            router.replace({ pathname: '/apply', params: { step: firstIncompleteStep(a.missing) } })
          }
        />
      ) : null}

      {a.approval_status === 'APPROVED' || a.approval_status === 'PAUSED' ? (
        <>
          {a.pending_content ? (
            <Banner tone="info" title="Changes are waiting for review">
              Customers see your current profile until our team approves your edits.
            </Banner>
          ) : null}
          <Button
            title="Switch to companion mode"
            loading={switching}
            onPress={switchToCompanion}
          />
        </>
      ) : null}

      {a.approval_status === 'SUBMITTED' ? (
        <Card>
          <AppText variant="strong">What happens next</AppText>
          <AppText color="textMuted">
            Our team checks your profile, photos and identity result. If something needs changing
            you will see a message here and can update your application.
          </AppText>
        </Card>
      ) : null}
    </Screen>
  );
}

const TITLE: Record<string, string> = {
  SUBMITTED: 'Application under review',
  MORE_INFO_REQUIRED: 'A few changes needed',
  REJECTED: 'Application not approved',
  APPROVED: 'You are approved!',
  PAUSED: 'Your profile is paused',
  SUSPENDED: 'Profile suspended',
  DRAFT: 'Application in progress',
};

const BODY: Record<string, string> = {
  SUBMITTED:
    'Thanks for applying. You cannot edit your application while it is being reviewed. Pull down to check for updates.',
  MORE_INFO_REQUIRED:
    'Our review team asked for more information. Update your application and submit it again.',
  REJECTED:
    'We could not approve your application. If you think this is a mistake, please contact support.',
  APPROVED:
    'Switch to companion mode to set your availability, create listings and answer requests.',
  PAUSED: 'You are hidden from search and new requests. Resume in companion mode at any time.',
  SUSPENDED: 'Your companion profile is suspended. Please contact support.',
  DRAFT: '',
};
