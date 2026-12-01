import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { z } from 'zod';

import { useAvailability, useCompanion, useCreateBooking, useVerification } from '@/api/hooks';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { SelectChip } from '@/components/Chip';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { EmptyState } from '@/components/EmptyState';
import { MapPicker } from '@/components/MapPicker';
import { Screen } from '@/components/Screen';
import { Row, Section } from '@/components/Section';
import { TextField } from '@/components/TextField';
import { formatPaise } from '@/lib/money';
import { daysWithSlots, durationsFor, startTimesOn } from '@/lib/slots';
import {
  formatDuration,
  formatIstDayLabel,
  formatIstRange,
  formatIstTime,
  toIstIso,
} from '@/lib/time';
import { useTheme } from '@/theme/theme';

const schema = z.object({
  listingId: z.string().min(1, 'Choose a listing'),
  day: z.string().min(1, 'Choose a date'),
  start: z.string().min(1, 'Choose a start time'),
  duration: z.number().int().positive('Choose a duration'),
  placeLabel: z
    .string()
    .trim()
    .min(2, 'Name a public meeting place, e.g. "Café Coffee Day, MI Road"')
    .max(200),
  pin: z
    .object({ lat: z.number(), lng: z.number() })
    .nullable()
    .refine((v) => v !== null, {
      message: 'Drop a pin on the map',
    }),
  note: z.string().max(500, 'At most 500 characters').optional(),
});
type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

const INDIA_CENTRE = { lat: 22.97, lng: 78.65 };

export default function BookingRequest() {
  // listingId / day / start / duration are optional preselections from the profile screen.
  const params = useLocalSearchParams<{
    companionId: string;
    listingId?: string;
    day?: string;
    start?: string;
    duration?: string;
  }>();
  const { companionId } = params;
  const { colors, spacing } = useTheme();
  const profile = useCompanion(companionId);
  const slots = useAvailability(companionId, 7);
  const verification = useVerification();
  const create = useCreateBooking();
  const [review, setReview] = useState<FormOut | null>(null);

  const listings = useMemo(
    () => (profile.data?.listings ?? []).filter((l) => l.active !== false),
    [profile.data],
  );

  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      listingId: params.listingId ?? '',
      day: params.day ?? '',
      start: params.start ?? '',
      duration: Number(params.duration) || 0,
      placeLabel: '',
      pin: null,
      note: '',
    },
  });
  const [listingIdRaw, day, start] = useWatch({
    control: form.control,
    name: ['listingId', 'day', 'start'],
  });
  const listingId = listingIdRaw || listings[0]?.id || '';
  const listing = listings.find((l) => l.id === listingId);
  const free = slots.data ?? [];
  const dayOptions = listing ? daysWithSlots(free, listing) : [];
  const startOptions = listing && day ? startTimesOn(free, listing, day) : [];
  const durationOptions = listing && start ? durationsFor(free, listing, new Date(start)) : [];

  const coords = profile.data?.approx_location?.coordinates;
  const center =
    coords && coords.length === 2
      ? { lat: Number(coords[1]), lng: Number(coords[0]) } // GeoJSON is [lng, lat]
      : INDIA_CENTRE;

  if (profile.isPending || slots.isPending) {
    return <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xxl }} />;
  }
  if (!profile.data) return <EmptyState title="Profile not available" />;
  if (verification.data?.status !== 'VERIFIED') {
    return (
      <Screen>
        <Banner tone="warning" title="Verification needed">
          You can request bookings once your identity is verified.
        </Banner>
        <Button title="Verify now" onPress={() => router.replace('/verification')} />
      </Screen>
    );
  }

  const set = (k: 'listingId' | 'day' | 'start', v: string) =>
    form.setValue(k, v, { shouldValidate: form.formState.isSubmitted });
  const setDuration = (v: number) =>
    form.setValue('duration', v, { shouldValidate: form.formState.isSubmitted });

  const onReview = form.handleSubmit((values) =>
    setReview({ ...values, listingId: values.listingId || listingId }),
  );

  const send = async () => {
    if (!review?.pin) return;
    const booking = await create.mutateAsync({
      companion_id: companionId,
      listing_id: review.listingId,
      start_at: toIstIso(review.start),
      duration_minutes: review.duration,
      meeting_point: { label: review.placeLabel.trim(), lat: review.pin.lat, lng: review.pin.lng },
      note: review.note?.trim() || null,
    });
    setReview(null);
    router.replace({ pathname: '/book/summary/[id]', params: { id: booking.id } });
  };

  const errors = form.formState.errors;

  return (
    <Screen footer={<Button title="Review request" onPress={onReview} />}>
      <AppText variant="displaySm" accessibilityRole="header">
        With {profile.data.display_name}
      </AppText>

      <Section title="1. Listing">
        <View style={{ gap: spacing.sm }}>
          {listings.map((l) => (
            <SelectChip
              key={l.id}
              label={`${l.title} · ${
                l.listing_type === 'PACKAGE' && l.package_price_paise != null
                  ? `${formatPaise(l.package_price_paise)} package`
                  : l.hourly_rate_paise != null
                    ? `${formatPaise(l.hourly_rate_paise)}/hr`
                    : ''
              }`}
              selected={l.id === listingId}
              onPress={() => {
                set('listingId', l.id);
                set('day', '');
                set('start', '');
                setDuration(0);
              }}
            />
          ))}
        </View>
      </Section>

      <Section title="2. Date">
        {dayOptions.length === 0 ? (
          <AppText color="textMuted">No free dates in the next 7 days for this listing.</AppText>
        ) : (
          <ChipRow>
            {dayOptions.map((d) => (
              <SelectChip
                key={d}
                label={formatIstDayLabel(d)}
                selected={d === day}
                onPress={() => {
                  if (!form.getValues('listingId')) set('listingId', listingId);
                  set('day', d);
                  set('start', '');
                  setDuration(0);
                }}
              />
            ))}
          </ChipRow>
        )}
        <FieldError message={errors.day?.message} />
      </Section>

      {day ? (
        <Section title="3. Start time (IST)">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {startOptions.map((t) => {
              const iso = t.toISOString();
              return (
                <SelectChip
                  key={iso}
                  label={formatIstTime(t)}
                  selected={iso === start}
                  onPress={() => {
                    set('start', iso);
                    const durations = durationsFor(free, listing!, t);
                    const current = form.getValues('duration');
                    setDuration(durations.includes(current) ? current : (durations[0] ?? 0));
                  }}
                />
              );
            })}
          </View>
          <FieldError message={errors.start?.message} />
        </Section>
      ) : null}

      {start ? (
        <Section title="4. Duration">
          <Controller
            control={form.control}
            name="duration"
            render={({ field }) => (
              <ChipRow>
                {durationOptions.map((m) => (
                  <SelectChip
                    key={m}
                    label={formatDuration(m)}
                    selected={m === field.value}
                    onPress={() => field.onChange(m)}
                  />
                ))}
              </ChipRow>
            )}
          />
          <FieldError message={errors.duration?.message} />
        </Section>
      ) : null}

      <Section title="5. Meeting place">
        <Controller
          control={form.control}
          name="placeLabel"
          render={({ field, fieldState }) => (
            <TextField
              label="Place name"
              placeholder="A public place, e.g. café, park gate, museum entrance"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              maxLength={200}
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={form.control}
          name="pin"
          render={({ field, fieldState }) => (
            <>
              <MapPicker center={center} value={field.value} onChange={field.onChange} />
              <FieldError message={fieldState.error?.message} />
            </>
          )}
        />
      </Section>

      <Section title="6. Note (optional)">
        <Controller
          control={form.control}
          name="note"
          render={({ field, fieldState }) => (
            <TextField
              label="Anything the companion should know"
              value={field.value ?? ''}
              onChangeText={field.onChange}
              multiline
              maxLength={500}
              hint="Do not share phone numbers or payment details; they are hidden automatically."
              error={fieldState.error?.message}
              style={{ minHeight: 88, textAlignVertical: 'top' }}
            />
          )}
        />
      </Section>

      <ConfirmSheet
        visible={review !== null}
        title="Send this request?"
        confirmLabel="Send request"
        loading={create.isPending}
        onClose={() => setReview(null)}
        onConfirm={send}
      >
        {review ? (
          <View style={{ gap: spacing.sm }}>
            <Row
              label="Listing"
              value={listings.find((l) => l.id === review.listingId)?.title ?? ''}
            />
            <Row
              label="When"
              value={formatIstRange(
                review.start,
                new Date(Date.parse(review.start) + review.duration * 60_000),
              )}
            />
            <Row label="Duration" value={formatDuration(review.duration)} />
            <Row label="Where" value={review.placeLabel} />
            <AppText variant="caption" color="textMuted">
              The total price is calculated by our server and shown on the next screen. You pay only
              after the companion accepts.
            </AppText>
          </View>
        ) : null}
      </ConfirmSheet>
    </Screen>
  );
}

function ChipRow({ children }: { children: ReactNode }) {
  const { spacing } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>{children}</View>
    </ScrollView>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <AppText variant="caption" color="danger">
      {message}
    </AppText>
  ) : null;
}
