import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import {
  useApplication,
  useCompanionRules,
  usePauseResume,
  useUpdateSettings,
  type Application,
} from '@/api/companionHooks';
import { useSession, useSignedInUser } from '@/auth/session';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Tag } from '@/components/Chip';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Screen } from '@/components/Screen';
import { Row } from '@/components/Section';
import { Stepper } from '@/components/Stepper';
import { toast } from '@/components/Toast';
import { ToggleRow } from '@/components/ToggleRow';
import { STATUS_COPY } from '@/lib/applicationWizard';
import { useTheme } from '@/theme/theme';

/** Companion profile: pause/resume, request settings, public preview, edit, switch mode. */
export default function CompanionProfileTab() {
  const { colors, spacing } = useTheme();
  const { phone } = useSignedInUser();
  const { setMode, signOut } = useSession();
  const app = useApplication();
  const rules = useCompanionRules();
  const pauseResume = usePauseResume();
  const [confirm, setConfirm] = useState<'pause' | 'logout' | null>(null);
  const a = app.data;

  if (app.isPending || !a) {
    return <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxl }} />;
  }
  const status = STATUS_COPY[a.approval_status];
  const paused = a.approval_status === 'PAUSED';

  return (
    <Screen refreshing={app.isRefetching} onRefresh={() => void app.refetch()}>
      <Card>
        <AppText variant="heading">{a.content.display_name || 'Your profile'}</AppText>
        <Row label="Status" value={<Tag label={status.label} tone={status.tone} />} />
        <Row label="Phone" value={phone} />
        {a.pending_content ? (
          <Banner tone="info" title="Changes are waiting for review">
            Customers see your current profile until our team approves your edits.
          </Banner>
        ) : null}
        {a.review_notes && !a.pending_content ? (
          <Banner tone="warning" title="Message from our review team">
            {a.review_notes}
          </Banner>
        ) : null}
        <Button
          variant="secondary"
          title="Edit profile"
          onPress={() => router.push({ pathname: '/apply', params: { edit: '1' } })}
        />
        <Button
          variant="secondary"
          title="View public profile"
          onPress={() => router.push('/companion/public-profile')}
        />
      </Card>

      <Card>
        <AppText variant="subheading">Taking requests</AppText>
        <AppText color="textMuted">
          {paused
            ? 'Paused: you are hidden from search and get no new requests. Existing bookings are not affected.'
            : 'You appear in search and customers can send you requests.'}
        </AppText>
        {paused ? (
          <Button
            title="Resume taking requests"
            loading={pauseResume.isPending}
            onPress={() =>
              pauseResume.mutate('resume', {
                onSuccess: () => toast.success('You are visible again'),
              })
            }
          />
        ) : a.approval_status === 'APPROVED' ? (
          <Button
            variant="secondary"
            title="Pause taking requests"
            onPress={() => setConfirm('pause')}
          />
        ) : null}
      </Card>

      <PreferencesCard
        key={`${a.request_preferences.min_customer_completed_bookings}-${a.location_required}`}
        app={a}
        max={rules.data?.max_min_customer_completed_bookings ?? 20}
      />

      <Button
        variant="secondary"
        title="Switch to customer mode"
        onPress={async () => {
          await setMode('customer');
          router.replace('/discover');
        }}
      />
      <Button title="Log out" variant="danger" onPress={() => setConfirm('logout')} />

      <ConfirmSheet
        visible={confirm === 'pause'}
        title="Pause taking requests?"
        confirmLabel="Pause"
        loading={pauseResume.isPending}
        onClose={() => setConfirm(null)}
        onConfirm={() =>
          pauseResume.mutate('pause', {
            onSuccess: () => {
              setConfirm(null);
              toast.success('Paused');
            },
          })
        }
      >
        You will be hidden from search and get no new requests. Bookings you already have stay as
        they are.
      </ConfirmSheet>
      <ConfirmSheet
        visible={confirm === 'logout'}
        title="Log out?"
        confirmLabel="Log out"
        danger
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          await signOut();
          setConfirm(null);
        }}
      >
        You will need a new SMS code to sign in again.
      </ConfirmSheet>
    </Screen>
  );
}

/** Request preferences, starting from the saved values (remounted when they change). */
function PreferencesCard({ app: a, max }: { app: Application; max: number }) {
  const settings = useUpdateSettings();
  const saved = a.request_preferences.min_customer_completed_bookings ?? 0;
  const [minBookings, setMinBookings] = useState(saved);
  const [locationRequired, setLocationRequired] = useState(a.location_required);
  const dirty = minBookings !== saved || locationRequired !== a.location_required;
  return (
    <Card>
      <AppText variant="subheading">Request preferences</AppText>
      <AppText variant="strong">Minimum completed bookings</AppText>
      <AppText variant="caption" color="textMuted">
        Only customers with at least this many completed bookings can request you. All customers are
        ID-verified.
      </AppText>
      <Stepper
        label="Minimum completed bookings"
        value={minBookings}
        min={0}
        max={max}
        onChange={setMinBookings}
      />
      <ToggleRow
        label="Location sharing required"
        help="Ask customers to share live location during the meetup."
        value={locationRequired}
        onChange={setLocationRequired}
      />
      <Button
        title="Save preferences"
        disabled={!dirty}
        loading={settings.isPending}
        onPress={() =>
          settings.mutate(
            {
              request_preferences: {
                verified_customers_only: a.request_preferences.verified_customers_only ?? true,
                min_customer_completed_bookings: minBookings,
              },
              location_required: locationRequired,
            },
            { onSuccess: () => toast.success('Preferences saved') },
          )
        }
      />
    </Card>
  );
}
