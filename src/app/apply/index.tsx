import { Redirect, router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useApplication, useCompanionRules, useSubmitApplication } from '@/api/companionHooks';
import { ApiError } from '@/api/errors';
import {
  AboutStep,
  ActivitiesStep,
  AreaStep,
  IdentityStep,
  PhotosStep,
  PoliciesStep,
  ReviewSummary,
  type StepProps,
} from '@/components/apply/WizardSteps';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import {
  firstIncompleteStep,
  isEditableApplication,
  isLiveProfile,
  isStepKey,
  LIVE_EDIT_STEPS,
  missingLabel,
  nextStep,
  previousStep,
  progress,
  STEP_TITLE,
  STEPS,
  type StepKey,
} from '@/lib/applicationWizard';
import { formErrors, type FormErrors } from '@/lib/formErrors';
import { useTheme } from '@/theme/theme';

/**
 * Companion application wizard, driven by the backend `missing` list. With `edit=1` on a live
 * (approved or paused) profile it edits the profile instead; those edits wait for staff review.
 * Params: step (optional) to open a given step.
 */
export default function ApplyWizard() {
  const params = useLocalSearchParams<{ step?: string; edit?: string }>();
  const { colors, spacing } = useTheme();
  const navigation = useNavigation();
  const app = useApplication();
  const rules = useCompanionRules();
  const [chosen, setStep] = useState<StepKey | null>(null);

  const data = app.data;
  const live = data ? isLiveProfile(data.approval_status) : false;
  const steps: readonly StepKey[] = live ? LIVE_EDIT_STEPS : STEPS;
  // Until the user moves, start at the requested step or the first one the backend reports missing.
  const requested = isStepKey(params.step) && steps.includes(params.step) ? params.step : null;
  const step: StepKey | null =
    chosen ?? (data ? (requested ?? (live ? 'about' : firstIncompleteStep(data.missing))) : null);

  useEffect(() => {
    navigation.setOptions({ title: live ? 'Edit profile' : 'Become a companion' });
  }, [navigation, live]);

  if (app.isPending || rules.isPending) {
    return <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxl }} />;
  }
  if (!data || !rules.data) {
    return (
      <EmptyState
        title="Could not load your application"
        action={<Button title="Try again" onPress={() => void app.refetch()} />}
      />
    );
  }
  // Submitted, rejected, suspended, or live without edit: the status screen explains.
  if (!isEditableApplication(data.approval_status) && !(live && params.edit === '1')) {
    return <Redirect href="/apply/status" />;
  }
  if (!step) return null;

  const index = steps.indexOf(step);
  const after = nextStep(step, steps);
  const goTo = (s: StepKey) => setStep(s);
  const onDone = () => {
    if (after) goTo(after);
    else if (live) {
      toast.success('Changes sent for review');
      router.back();
    }
  };
  const doneLabel = after ? 'Save and continue' : live ? 'Save changes' : 'Continue';
  const props: StepProps = { app: data, rules: rules.data, onDone, doneLabel };
  const before = previousStep(step, steps);

  return (
    <Screen refreshing={app.isRefetching} onRefresh={() => void app.refetch()}>
      <ProgressBar
        value={live ? (index + 1) / steps.length : progress(data.missing)}
        caption={`Step ${index + 1} of ${steps.length} · ${STEP_TITLE[step]}`}
      />
      <AppText variant="displaySm" accessibilityRole="header">
        {STEP_TITLE[step]}
      </AppText>

      {data.approval_status === 'MORE_INFO_REQUIRED' && data.review_notes ? (
        <Banner tone="warning" title="Message from our review team">
          {data.review_notes}
        </Banner>
      ) : null}
      {live ? (
        <Banner tone="info" title="Edits are reviewed first">
          Customers keep seeing your current profile until our team approves the changes.
        </Banner>
      ) : null}

      {/* key: remount a step's form when the user moves between steps */}
      <View key={step}>
        {step === 'about' ? <AboutStep {...props} /> : null}
        {step === 'activities' ? <ActivitiesStep {...props} /> : null}
        {step === 'photos' ? <PhotosStep {...props} /> : null}
        {step === 'area' ? <AreaStep {...props} /> : null}
        {step === 'policies' ? <PoliciesStep {...props} /> : null}
        {step === 'identity' ? <IdentityStep {...props} /> : null}
        {step === 'review' ? <ReviewStep {...props} onEdit={goTo} /> : null}
      </View>

      {before ? (
        <Button
          variant="ghost"
          title={`Back to ${STEP_TITLE[before].toLowerCase()}`}
          onPress={() => goTo(before)}
        />
      ) : null}
    </Screen>
  );
}

function ReviewStep({ app, rules, onEdit }: StepProps & { onEdit: (s: StepKey) => void }) {
  const { spacing } = useTheme();
  const submit = useSubmitApplication();
  const [errors, setErrors] = useState<FormErrors | null>(null);
  const titles = Object.fromEntries(rules.consents.map((c) => [c.key, c.title]));
  // 400 on submit: `details.missing` (incomplete) and/or `details.problems` (content checks).
  const missing =
    submit.error instanceof ApiError && Array.isArray(submit.error.details.missing)
      ? submit.error.details.missing.filter((m): m is string => typeof m === 'string')
      : [];
  const problems = Object.entries(errors?.fields ?? {}).flatMap(([field, list]) =>
    list.map((t) => (field === '_' ? t : `${missingLabel(field)}: ${t}`)),
  );

  return (
    <View style={{ gap: spacing.lg }}>
      <AppText color="textMuted">
        Check your application. Our team reviews every application before you can take bookings.
      </AppText>
      <ReviewSummary app={app} rules={rules} onEdit={onEdit} />
      {errors ? (
        <Banner tone="danger" title={errors.message}>
          {[...missing.map((m) => missingLabel(m, titles)), ...problems].join('\n') || undefined}
        </Banner>
      ) : null}
      <Button
        title="Submit application"
        disabled={app.missing.length > 0}
        loading={submit.isPending}
        accessibilityHint={app.missing.length ? 'Complete the items listed above first' : undefined}
        onPress={async () => {
          setErrors(null);
          try {
            await submit.mutateAsync();
            toast.success('Application submitted');
            router.replace('/apply/status');
          } catch (e) {
            setErrors(formErrors(e));
          }
        }}
      />
    </View>
  );
}
