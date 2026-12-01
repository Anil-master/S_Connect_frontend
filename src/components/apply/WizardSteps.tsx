/**
 * The steps of the companion application wizard (and of editing a live profile). Each step saves
 * to the backend and shows the backend's answer; completeness comes from the backend `missing` list.
 */
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import {
  useDevPassIdentity,
  useSetLocation,
  useUpdateContent,
  type Application,
  type CompanionRules,
  type ProfileContent,
} from '@/api/companionHooks';
import { useSignedInUser } from '@/auth/session';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { SelectChip, Tag } from '@/components/Chip';
import { MapPicker, type LatLng } from '@/components/MapPicker';
import { TagInput } from '@/components/TagInput';
import { TextField } from '@/components/TextField';
import {
  isLiveProfile,
  isStepComplete,
  missingConsents,
  missingLabel,
  STEP_TITLE,
  stepForMissing,
  type StepKey,
} from '@/lib/applicationWizard';
import { SHOW_DEV_TOOLS } from '@/lib/config';
import { fieldError, formErrors, type FormErrors } from '@/lib/formErrors';
import { useTheme } from '@/theme/theme';

export type StepProps = {
  app: Application;
  rules: CompanionRules;
  /** Called after a successful save: go to the next step. */
  onDone: () => void;
  doneLabel: string;
};

/** The content the user is editing: pending edits of a live profile, else the (draft) content. */
export function editableContent(app: Application): ProfileContent {
  const c = isLiveProfile(app.approval_status) ? (app.pending_content ?? app.content) : app.content;
  return {
    display_name: c.display_name ?? '',
    bio: c.bio ?? '',
    city: c.city ?? '',
    languages: c.languages ?? [],
    interests: c.interests ?? [],
    activities: c.activities ?? [],
    photo_refs: c.photo_refs ?? [],
  };
}

/** Save the full content with one step's changes; backend problems come back per field. */
function useContentSave(app: Application) {
  const update = useUpdateContent();
  const [errors, setErrors] = useState<FormErrors | null>(null);
  const save = async (patch: Partial<ProfileContent>): Promise<boolean> => {
    setErrors(null);
    try {
      await update.mutateAsync({ ...editableContent(app), ...patch });
      return true;
    } catch (e) {
      setErrors(formErrors(e));
      return false;
    }
  };
  return { save, errors, saving: update.isPending };
}

function ErrorBanner({ errors }: { errors: FormErrors | null }) {
  if (!errors) return null;
  const general = errors.fields._;
  return (
    <Banner tone="danger" title={errors.message}>
      {general?.length ? general.join('\n') : undefined}
    </Banner>
  );
}

function MissingHint({ app, step }: { app: Application; step: StepKey }) {
  if (isLiveProfile(app.approval_status) || isStepComplete(step, app.missing)) return null;
  return (
    <AppText variant="caption" color="warning">
      Still needed:{' '}
      {app.missing
        .filter((m) => stepForMissing(m) === step)
        .map((m) => missingLabel(m))
        .join(', ')}
    </AppText>
  );
}

// ---------------------------------------------------------------- About you

export function AboutStep({ app, rules, onDone, doneLabel }: StepProps) {
  const { spacing } = useTheme();
  const initial = editableContent(app);
  const [displayName, setDisplayName] = useState(initial.display_name);
  const [bio, setBio] = useState(initial.bio);
  const [city, setCity] = useState(initial.city);
  const [languages, setLanguages] = useState(initial.languages ?? []);
  const [interests, setInterests] = useState(initial.interests ?? []);
  const { save, errors, saving } = useContentSave(app);
  const bioLen = bio.trim().length;
  const bioShort = bioLen < rules.bio_min_chars;

  return (
    <View style={{ gap: spacing.lg }}>
      <MissingHint app={app} step="about" />
      <ErrorBanner errors={errors} />
      <TextField
        label="Display name"
        value={displayName}
        onChangeText={setDisplayName}
        maxLength={rules.display_name_max_chars}
        autoCapitalize="words"
        hint="Shown to customers. First name or a nickname; no contact details."
        error={fieldError(errors, 'display_name')}
      />
      <View style={{ gap: spacing.xs }}>
        <TextField
          label="Bio"
          value={bio}
          onChangeText={setBio}
          multiline
          maxLength={rules.bio_max_chars}
          style={{ minHeight: 140, textAlignVertical: 'top' }}
          placeholder="What do you enjoy, and what is a meetup with you like?"
          error={fieldError(errors, 'bio')}
        />
        <AppText
          variant="caption"
          color={bioShort ? 'warning' : 'textMuted'}
          accessibilityLiveRegion="polite"
        >
          {bioLen} / {rules.bio_max_chars} characters
          {bioShort ? ` · at least ${rules.bio_min_chars} needed` : ''}
        </AppText>
        <AppText variant="caption" color="textMuted">
          Phone numbers, emails, social handles, payment details and romantic or intimate services
          are not allowed.
        </AppText>
      </View>
      <TextField
        label="City"
        value={city}
        onChangeText={setCity}
        maxLength={60}
        autoCapitalize="words"
        error={fieldError(errors, 'city')}
      />
      <TagInput
        label="Languages"
        values={languages}
        onChange={setLanguages}
        placeholder="Hindi, English"
        error={fieldError(errors, 'languages')}
      />
      <TagInput
        label="Interests"
        values={interests}
        onChange={setInterests}
        placeholder="Books, street food"
        error={fieldError(errors, 'interests')}
      />
      <Button
        title={doneLabel}
        loading={saving}
        onPress={async () => {
          const ok = await save({
            display_name: displayName.trim(),
            bio: bio.trim(),
            city: city.trim(),
            languages,
            interests,
          });
          if (ok) onDone();
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Activities

export function ActivitiesStep({ app, rules, onDone, doneLabel }: StepProps) {
  const { spacing } = useTheme();
  const [selected, setSelected] = useState<string[]>(editableContent(app).activities ?? []);
  const { save, errors, saving } = useContentSave(app);
  const toggle = (key: string) =>
    setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));
  return (
    <View style={{ gap: spacing.lg }}>
      <AppText color="textMuted">
        Choose the activities you would like to do with customers. You can only create listings for
        these.
      </AppText>
      <MissingHint app={app} step="activities" />
      <ErrorBanner errors={errors} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {rules.activity_categories.map((a) => (
          <SelectChip
            key={a.key}
            label={a.label}
            selected={selected.includes(a.key)}
            onPress={() => toggle(a.key)}
          />
        ))}
      </View>
      <Button
        title={doneLabel}
        loading={saving}
        onPress={async () => {
          if (await save({ activities: selected })) onDone();
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Photos (placeholder refs)

export function PhotosStep({ app, rules, onDone, doneLabel }: StepProps) {
  const { colors, radii, spacing } = useTheme();
  const { userId } = useSignedInUser();
  const [photos, setPhotos] = useState<string[]>(editableContent(app).photo_refs ?? []);
  const { save, errors, saving } = useContentSave(app);
  const full = photos.length >= rules.max_photos;
  return (
    <View style={{ gap: spacing.lg }}>
      <Banner tone="info" title="Photo upload is coming soon">
        For now, “Add photo” stores a placeholder reference so you can complete your application.
        Real photo upload will replace these.
      </Banner>
      <MissingHint app={app} step="photos" />
      <ErrorBanner errors={errors} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {photos.map((ref, i) => (
          <View
            key={ref}
            style={{
              width: 100,
              height: 120,
              borderRadius: radii.tile,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
            }}
          >
            <AppText variant="heading" color="accent">
              {i + 1}
            </AppText>
            <AppText variant="caption" color="accent">
              {i === 0 ? 'Main photo' : 'Photo'}
            </AppText>
            <Button
              compact
              variant="ghost"
              title="Remove"
              accessibilityHint={`Remove photo ${i + 1}`}
              onPress={() => setPhotos((p) => p.filter((x) => x !== ref))}
            />
          </View>
        ))}
      </View>
      <AppText variant="caption" color="textMuted">
        {photos.length} of up to {rules.max_photos} photos. The first one is shown in search.
      </AppText>
      <Button
        variant="secondary"
        title="Add photo (placeholder)"
        disabled={full}
        onPress={() =>
          setPhotos((p) => [...p, `placeholder/${userId}/${Date.now()}-${p.length + 1}.jpg`])
        }
      />
      <Button
        title={doneLabel}
        loading={saving}
        onPress={async () => {
          if (await save({ photo_refs: photos })) onDone();
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Approximate area

/** Default map centre before a pin is placed (the demo city). The backend stores only a grid cell. */
const DEFAULT_CENTER: LatLng = { lat: 26.9124, lng: 75.7873 };

export function AreaStep({ app, rules, onDone, doneLabel }: StepProps) {
  const { spacing } = useTheme();
  const [pin, setPin] = useState<LatLng | null>(null);
  const setLocation = useSetLocation();
  const km = rules.location_grid_km;
  return (
    <View style={{ gap: spacing.lg }}>
      <Banner tone="accent" title={`Only an area of about ${km} km is ever shown`}>
        {`Place the pin roughly where you usually meet people, not your home. We round it to a grid of about ${km} km before saving, so your exact location is never stored or shown to customers.`}
      </Banner>
      <MissingHint app={app} step="area" />
      {app.location_set && !pin ? (
        <Banner tone="success">Your approximate area is saved. Move the pin to change it.</Banner>
      ) : null}
      <MapPicker
        center={DEFAULT_CENTER}
        value={pin}
        onChange={setPin}
        copy={{
          emptyHint: 'Tap the map to place a pin in your usual area.',
          placedHint: `Pin placed. Only the surrounding ~${km} km area is saved.`,
          mapLabel: 'Map. Tap to place a pin in your approximate area.',
          webHint:
            'The map is available in the phone app. On web, use your current location or the city centre; only the surrounding area is saved.',
          centerLabel: 'City centre',
        }}
      />
      <Button
        title={pin ? `Save area and ${doneLabel.toLowerCase()}` : doneLabel}
        loading={setLocation.isPending}
        disabled={!pin && !app.location_set}
        onPress={async () => {
          if (!pin) return onDone();
          const ok = await setLocation
            .mutateAsync(pin)
            .then(() => true)
            .catch(() => false);
          if (ok) onDone();
        }}
      />
    </View>
  );
}

// ---------------------------------------------------------------- Policies

export function PoliciesStep({ app, rules, onDone, doneLabel }: StepProps) {
  const { spacing } = useTheme();
  const open = new Set(missingConsents(app.missing));
  return (
    <View style={{ gap: spacing.md }}>
      <AppText color="textMuted">
        Open and accept each policy. Accepting records the current version with the date.
      </AppText>
      {rules.consents.map((c) => {
        const accepted = !open.has(c.key);
        return (
          <Card
            key={c.key}
            onPress={() => router.push({ pathname: '/apply/policy/[key]', params: { key: c.key } })}
            accessibilityLabel={`${c.title}, ${accepted ? 'accepted' : 'not accepted yet'}`}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={{ flex: 1, gap: spacing.xxs }}>
                <AppText variant="subheading">{c.title}</AppText>
                <AppText variant="caption" color="textMuted">
                  Version {c.version}
                </AppText>
              </View>
              <Tag
                label={accepted ? 'Accepted' : 'Read & accept'}
                icon={accepted ? Check : undefined}
                tone={accepted ? 'success' : 'warning'}
              />
            </View>
          </Card>
        );
      })}
      <Button title={doneLabel} onPress={onDone} />
    </View>
  );
}

// ---------------------------------------------------------------- Identity check

export function IdentityStep({ app, onDone, doneLabel }: StepProps) {
  const { spacing } = useTheme();
  const { userId } = useSignedInUser();
  const devPass = useDevPassIdentity();
  return (
    <View style={{ gap: spacing.lg }}>
      {app.identity_verified ? (
        <Banner tone="success" title="Identity verified">
          Your ID and selfie check passed. Customers see an “ID verified” badge on your profile.
        </Banner>
      ) : (
        <>
          <AppText color="textMuted">
            Companions confirm their identity with a government ID and a live selfie, checked by our
            verification partner. You must be 18 or older. Your documents are never shown to
            customers.
          </AppText>
          <Banner tone="info" title="Not available in this build yet">
            The in-app ID and selfie check arrives with the verification partner’s SDK.
          </Banner>
          {SHOW_DEV_TOOLS ? (
            <Button
              variant="dev"
              title="Dev: pass identity check"
              loading={devPass.isPending}
              onPress={() => devPass.mutate(userId)}
            />
          ) : null}
        </>
      )}
      <Button title={doneLabel} onPress={onDone} />
    </View>
  );
}

// ---------------------------------------------------------------- Review

export function ReviewSummary({
  app,
  rules,
  onEdit,
}: {
  app: Application;
  rules: CompanionRules;
  onEdit: (step: StepKey) => void;
}) {
  const { spacing } = useTheme();
  const c = editableContent(app);
  const label = (key: string) => rules.activity_categories.find((a) => a.key === key)?.label ?? key;
  const titles = Object.fromEntries(rules.consents.map((x) => [x.key, x.title]));
  const sections: { step: StepKey; lines: string[] }[] = [
    {
      step: 'about',
      lines: [
        c.display_name || '—',
        c.city || '—',
        `Bio: ${c.bio.trim().length} characters`,
        c.languages?.length ? `Languages: ${c.languages.join(', ')}` : 'Languages: —',
      ],
    },
    { step: 'activities', lines: [c.activities?.map(label).join(', ') || '—'] },
    { step: 'photos', lines: [`${c.photo_refs?.length ?? 0} photo(s)`] },
    { step: 'area', lines: [app.location_set ? 'Approximate area saved' : 'Not set'] },
    {
      step: 'policies',
      lines: [
        missingConsents(app.missing).length
          ? `${missingConsents(app.missing).length} still to accept`
          : 'All accepted',
      ],
    },
    { step: 'identity', lines: [app.identity_verified ? 'Verified' : 'Not verified yet'] },
  ];
  return (
    <View style={{ gap: spacing.sm }}>
      {sections.map((s) => {
        const done = isStepComplete(s.step, app.missing);
        return (
          <Card key={s.step}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <AppText variant="subheading" style={{ flex: 1 }}>
                {STEP_TITLE[s.step]}
              </AppText>
              <Tag
                label={done ? 'Done' : 'Needed'}
                icon={done ? Check : undefined}
                tone={done ? 'success' : 'warning'}
              />
            </View>
            {s.lines.map((l) => (
              <AppText key={l} color="textMuted" numberOfLines={2}>
                {l}
              </AppText>
            ))}
            <Button
              compact
              variant="ghost"
              title={`Edit ${STEP_TITLE[s.step].toLowerCase()}`}
              onPress={() => onEdit(s.step)}
              style={{ alignSelf: 'flex-start' }}
            />
          </Card>
        );
      })}
      {app.missing.length ? (
        <Card>
          <AppText variant="strong">Still needed before you can submit</AppText>
          {app.missing.map((m) => (
            <AppText key={m} color="warning">
              • {missingLabel(m, titles)}
            </AppText>
          ))}
        </Card>
      ) : null}
    </View>
  );
}
