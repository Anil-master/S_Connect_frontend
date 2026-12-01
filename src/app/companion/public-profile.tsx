import { ActivityIndicator } from 'react-native';

import { useApplication } from '@/api/companionHooks';
import { useAvailability, useCompanion } from '@/api/hooks';
import { useSignedInUser } from '@/auth/session';
import { Banner } from '@/components/Banner';
import { EmptyState } from '@/components/EmptyState';
import { PublicProfileView } from '@/components/PublicProfileView';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/theme/theme';

/** My profile exactly as customers get it from GET /companions/{id}. */
export default function MyPublicProfile() {
  const { userId } = useSignedInUser();
  const { colors, spacing } = useTheme();
  const app = useApplication();
  const profile = useCompanion(userId, { silent: true });
  const slots = useAvailability(userId, 7);

  if (profile.isPending) {
    return <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxl }} />;
  }
  if (!profile.data) {
    return (
      <EmptyState
        title="Customers cannot see your profile right now"
        message={
          app.data?.approval_status === 'PAUSED'
            ? 'You are paused. Resume taking requests in Profile to be visible again.'
            : 'Only approved, active profiles are shown to customers.'
        }
      />
    );
  }
  return (
    <Screen
      refreshing={profile.isRefetching}
      onRefresh={() => {
        void profile.refetch();
        void slots.refetch();
      }}
    >
      <Banner tone="info" title="This is what customers see">
        {app.data?.pending_content
          ? 'Your edits are waiting for review and are not shown yet.'
          : 'Your exact location, phone number and documents are never shown.'}
      </Banner>
      <PublicProfileView profile={profile.data} slots={slots.data} slotsLoading={slots.isPending} />
    </Screen>
  );
}
