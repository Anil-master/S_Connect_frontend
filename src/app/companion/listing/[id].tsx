import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import {
  useApplication,
  useCompanionRules,
  useMyListings,
  useSaveListing,
  type CompanionRules,
  type Listing,
  type ListingInput,
} from '@/api/companionHooks';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { SelectChip } from '@/components/Chip';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { TextField } from '@/components/TextField';
import { toast } from '@/components/Toast';
import { fieldError, formErrors, type FormErrors } from '@/lib/formErrors';
import { formatPaise, rupeesToPaise } from '@/lib/money';
import { formatDuration } from '@/lib/time';
import { useTheme } from '@/theme/theme';

type ListingType = ListingInput['listing_type'];

const lines = (text: string) =>
  text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

/** Typed rupees -> paise for the API, or null when not a number. The backend checks the range. */
function parseRupees(text: string): number | null {
  const n = Number(text.replace(/[,₹\s]/g, ''));
  return text.trim() && Number.isFinite(n) && n > 0 ? rupeesToPaise(n) : null;
}

/** Create (id = "new") or edit a listing: hourly or package, categories from the approved profile. */
export default function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { colors, spacing } = useTheme();
  const navigation = useNavigation();
  const rules = useCompanionRules();
  const app = useApplication();
  const listings = useMyListings();

  useEffect(() => {
    navigation.setOptions({ title: isNew ? 'New listing' : 'Edit listing' });
  }, [navigation, isNew]);

  if (rules.isPending || app.isPending || (!isNew && listings.isPending)) {
    return <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxl }} />;
  }
  const existing = isNew ? undefined : listings.data?.find((l) => l.id === id);
  if (!isNew && !existing) return <EmptyState title="Listing not found" />;
  return (
    <ListingForm
      existing={existing}
      rules={rules.data}
      activities={app.data?.content.activities ?? []}
    />
  );
}

const rupees = (paise: number | null | undefined) => (paise != null ? String(paise / 100) : '');

/** The form, mounted once the listing (when editing) has loaded, so state starts filled. */
function ListingForm({
  existing,
  rules: r,
  activities: allowed,
}: {
  existing: Listing | undefined;
  rules: CompanionRules | undefined;
  /** Activities of the approved (live) profile; pending edits do not count yet. */
  activities: string[];
}) {
  const isNew = !existing;
  const { spacing } = useTheme();
  const save = useSaveListing(existing?.id);
  const [category, setCategory] = useState(existing?.category ?? '');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [type, setType] = useState<ListingType>(existing?.listing_type ?? 'HOURLY');
  const [rate, setRate] = useState(rupees(existing?.hourly_rate_paise));
  const [packagePrice, setPackagePrice] = useState(rupees(existing?.package_price_paise));
  const [duration, setDuration] = useState<number | null>(
    existing?.package_duration_minutes ?? null,
  );
  const [inclusions, setInclusions] = useState((existing?.inclusions ?? []).join('\n'));
  const [exclusions, setExclusions] = useState((existing?.exclusions ?? []).join('\n'));
  const [errors, setErrors] = useState<FormErrors | null>(null);

  const categories = (r?.activity_categories ?? []).filter((c) => allowed.includes(c.key));
  const durations: number[] = [];
  if (r) {
    for (let m = r.min_duration_minutes; m <= r.max_duration_minutes; m += r.duration_step_minutes)
      durations.push(m);
  }
  const range = r
    ? `${formatPaise(r.min_hourly_rate_paise)} – ${formatPaise(r.max_hourly_rate_paise)} per hour`
    : '';

  const onSave = async () => {
    setErrors(null);
    const body: ListingInput = {
      category,
      title: title.trim(),
      description: description.trim(),
      listing_type: type,
      hourly_rate_paise: type === 'HOURLY' ? parseRupees(rate) : null,
      package_price_paise: type === 'PACKAGE' ? parseRupees(packagePrice) : null,
      package_duration_minutes: type === 'PACKAGE' ? duration : null,
      inclusions: lines(inclusions),
      exclusions: lines(exclusions),
    };
    try {
      await save.mutateAsync(body);
      toast.success(isNew ? 'Listing created' : 'Listing saved');
      router.back();
    } catch (e) {
      setErrors(formErrors(e));
    }
  };

  return (
    <Screen
      footer={
        <Button
          title={isNew ? 'Create listing' : 'Save listing'}
          loading={save.isPending}
          onPress={onSave}
        />
      }
    >
      {errors ? (
        <Banner tone="danger" title={errors.message}>
          {(errors.fields._ ?? []).join('\n') || undefined}
        </Banner>
      ) : null}

      <Section title="Activity">
        {categories.length === 0 ? (
          <AppText color="textMuted">
            Your approved profile has no activities yet. Add them with Edit profile; listings can
            use them once our team approves the change.
          </AppText>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {categories.map((c) => (
              <SelectChip
                key={c.key}
                label={c.label}
                selected={category === c.key}
                onPress={() => setCategory(c.key)}
              />
            ))}
          </View>
        )}
        {fieldError(errors, 'category') ? (
          <AppText variant="caption" color="danger">
            {fieldError(errors, 'category')}
          </AppText>
        ) : null}
      </Section>

      <TextField
        label="Title"
        value={title}
        onChangeText={setTitle}
        maxLength={80}
        placeholder="Coffee and conversation in C-Scheme"
        hint="3–80 characters"
        error={fieldError(errors, 'title')}
      />
      <TextField
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        maxLength={1000}
        multiline
        style={{ minHeight: 100, textAlignVertical: 'top' }}
        error={fieldError(errors, 'description')}
      />

      <Section title="Price">
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <SelectChip
            label="Per hour"
            selected={type === 'HOURLY'}
            onPress={() => setType('HOURLY')}
          />
          <SelectChip
            label="Package"
            selected={type === 'PACKAGE'}
            onPress={() => setType('PACKAGE')}
          />
        </View>
        {type === 'HOURLY' ? (
          <TextField
            label="Price per hour (₹)"
            value={rate}
            onChangeText={setRate}
            keyboardType="number-pad"
            placeholder="500"
            hint={`Allowed: ${range}`}
            error={fieldError(errors, 'hourly_rate_paise')}
          />
        ) : (
          <>
            <TextField
              label="Package price (₹)"
              value={packagePrice}
              onChangeText={setPackagePrice}
              keyboardType="number-pad"
              placeholder="1500"
              hint={`The price per hour must be within ${range}`}
              error={fieldError(errors, 'package_price_paise')}
            />
            <AppText variant="strong">Length</AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {durations.map((m) => (
                <SelectChip
                  key={m}
                  label={formatDuration(m)}
                  selected={duration === m}
                  onPress={() => setDuration(m)}
                />
              ))}
            </View>
          </>
        )}
        <Banner tone="info">
          Price changes apply to new requests only. Existing bookings always keep the price they
          were made with.
        </Banner>
      </Section>

      <TextField
        label="What is included (one per line, optional)"
        value={inclusions}
        onChangeText={setInclusions}
        multiline
        style={{ minHeight: 80, textAlignVertical: 'top' }}
        placeholder="Company for the agreed time"
        error={fieldError(errors, 'inclusions')}
      />
      <TextField
        label="Not included (one per line, optional)"
        value={exclusions}
        onChangeText={setExclusions}
        multiline
        style={{ minHeight: 80, textAlignVertical: 'top' }}
        placeholder="Food and drinks (each pays their own)"
      />
    </Screen>
  );
}
