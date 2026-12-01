import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import {
  useAddWindow,
  useCompanionBookings,
  useCompanionRules,
  useMyWindows,
  useRemoveWindow,
  type AvailabilityWindow,
  type CompanionBooking,
} from '@/api/companionHooks';
import { AppText } from '@/components/AppText';
import { Banner } from '@/components/Banner';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { SelectChip } from '@/components/Chip';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Screen } from '@/components/Screen';
import { toast } from '@/components/Toast';
import {
  formatClock,
  rangeForDays,
  segmentOnDay,
  timeOptions,
  weekDays,
  windowRange,
} from '@/lib/calendar';
import { COMPANION_STATUS_LABEL } from '@/lib/companionBooking';
import { formErrors, type FormErrors } from '@/lib/formErrors';
import { formatIstDayLabel, formatIstTime, istDayKey, nextIstDays } from '@/lib/time';
import { useTheme } from '@/theme/theme';

/** Bookings that take time in the calendar (pending requests shown too, so nothing surprises). */
const CALENDAR_STATUSES = new Set([
  'REQUESTED',
  'ACCEPTED_AWAITING_PAYMENT',
  'CONFIRMED',
  'IN_PROGRESS',
]);

/** Week view of availability windows and bookings, with add / remove window. */
export default function CalendarTab() {
  const { colors, spacing } = useTheme();
  const rules = useCompanionRules();
  const [week, setWeek] = useState(0);
  const days = useMemo(() => weekDays(week), [week]);
  const range = rangeForDays(days);
  const windows = useMyWindows(range);
  const bookings = useCompanionBookings();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<AvailabilityWindow | null>(null);
  const maxWeek = Math.max(0, Math.ceil((rules.data?.availability_horizon_days ?? 60) / 7) - 1);
  const active = (bookings.data ?? []).filter((b) => CALENDAR_STATUSES.has(b.status));

  return (
    <Screen
      refreshing={windows.isRefetching || bookings.isRefetching}
      onRefresh={() => {
        void windows.refetch();
        void bookings.refetch();
      }}
      footer={<Button title="Add availability" onPress={() => setAdding(true)} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Button
          compact
          variant="secondary"
          title="‹"
          accessibilityHint="Previous week"
          disabled={week === 0}
          onPress={() => setWeek((w) => w - 1)}
          style={{ width: 48 }}
        />
        <AppText variant="subheading" style={{ flex: 1, textAlign: 'center' }}>
          {week === 0
            ? 'This week'
            : `${formatIstDayLabel(days[0] ?? '')} – ${formatIstDayLabel(days[6] ?? '')}`}
        </AppText>
        <Button
          compact
          variant="secondary"
          title="›"
          accessibilityHint="Next week"
          disabled={week >= maxWeek}
          onPress={() => setWeek((w) => w + 1)}
          style={{ width: 48 }}
        />
      </View>
      <Legend />
      {windows.isPending ? <ActivityIndicator color={colors.accent} /> : null}
      {days.map((day) => (
        <DayCard
          key={day}
          day={day}
          windows={(windows.data ?? []).filter((w) => segmentOnDay(w.start_at, w.end_at, day))}
          bookings={active.filter((b) => segmentOnDay(b.start_at, b.end_at, day))}
          onRemove={setRemoving}
        />
      ))}
      <AppText variant="caption" color="textMuted">
        Times are in IST. Customers can request bookings inside your availability, starting at least
        3 hours ahead.
      </AppText>

      {adding && rules.data ? (
        <AddWindowSheet
          horizonDays={rules.data.availability_horizon_days}
          maxHours={rules.data.max_availability_window_hours}
          onClose={() => setAdding(false)}
        />
      ) : null}
      <RemoveWindowSheet window={removing} onClose={() => setRemoving(null)} />
    </Screen>
  );
}

function Legend() {
  const { colors, spacing, radii } = useTheme();
  const item = (bg: string, label: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
      <View style={{ width: 14, height: 10, borderRadius: radii.sm, backgroundColor: bg }} />
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', gap: spacing.lg }}>
      {item(colors.successMuted, 'Available')}
      {item(colors.accent, 'Booked')}
      {item(colors.warning, 'Request')}
    </View>
  );
}

function DayCard({
  day,
  windows,
  bookings,
  onRemove,
}: {
  day: string;
  windows: AvailabilityWindow[];
  bookings: CompanionBooking[];
  onRemove: (w: AvailabilityWindow) => void;
}) {
  const { colors, spacing, radii } = useTheme();
  const empty = windows.length === 0 && bookings.length === 0;
  return (
    <Card>
      <AppText variant="strong">{formatIstDayLabel(day)}</AppText>
      {/* 24 h track: availability underneath, bookings on top */}
      <View
        aria-hidden
        style={{
          height: 18,
          borderRadius: radii.sm,
          backgroundColor: colors.surfaceMuted,
          overflow: 'hidden',
        }}
      >
        {windows.map((w) => {
          const s = segmentOnDay(w.start_at, w.end_at, day);
          return s ? (
            <View
              key={w.id}
              style={{
                position: 'absolute',
                left: `${s.left * 100}%`,
                width: `${s.width * 100}%`,
                top: 0,
                bottom: 0,
                backgroundColor: colors.successMuted,
              }}
            />
          ) : null;
        })}
        {bookings.map((b) => {
          const s = segmentOnDay(b.start_at, b.end_at, day);
          return s ? (
            <View
              key={b.id}
              style={{
                position: 'absolute',
                left: `${s.left * 100}%`,
                width: `${s.width * 100}%`,
                top: 3,
                bottom: 3,
                borderRadius: 3,
                backgroundColor: b.status === 'REQUESTED' ? colors.warning : colors.accent,
              }}
            />
          ) : null;
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['0', '6', '12', '18', '24'].map((h) => (
          <AppText key={h} variant="caption" color="textMuted">
            {h}
          </AppText>
        ))}
      </View>
      {empty ? <AppText color="textMuted">Not available</AppText> : null}
      {windows.map((w) => (
        <View key={w.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <AppText style={{ flex: 1 }}>
            Available {formatIstTime(w.start_at)} – {formatIstTime(w.end_at)}
          </AppText>
          <Button
            compact
            variant="ghost"
            title="Remove"
            accessibilityHint={`Remove availability ${formatIstTime(w.start_at)} to ${formatIstTime(w.end_at)}`}
            onPress={() => onRemove(w)}
          />
        </View>
      ))}
      {bookings.map((b) => (
        <Pressable
          key={b.id}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/companion/booking/[id]', params: { id: b.id } })}
          style={{ minHeight: 40, justifyContent: 'center' }}
        >
          <AppText color={b.status === 'REQUESTED' ? 'warning' : 'accent'}>
            {formatIstTime(b.start_at)} – {formatIstTime(b.end_at)} · {b.customer.display_name} ·{' '}
            {COMPANION_STATUS_LABEL[b.status]} ›
          </AppText>
        </Pressable>
      ))}
    </Card>
  );
}

function ChipRow({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
  label: string;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="strong">{label}</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {options.map((o) => (
            <SelectChip
              key={o.key}
              label={o.label}
              selected={o.key === value}
              onPress={() => onChange(o.key)}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function AddWindowSheet({
  horizonDays,
  maxHours,
  onClose,
}: {
  horizonDays: number;
  maxHours: number;
  onClose: () => void;
}) {
  const { spacing } = useTheme();
  const add = useAddWindow();
  const days = useMemo(() => nextIstDays(horizonDays), [horizonDays]);
  const times = useMemo(() => timeOptions(30).map((t) => ({ key: t, label: formatClock(t) })), []);
  const [day, setDay] = useState(days[0] ?? '');
  const [start, setStart] = useState('10:00');
  const [end, setEnd] = useState('18:00');
  const [errors, setErrors] = useState<FormErrors | null>(null);
  const range = windowRange(day, start, end);

  return (
    <ConfirmSheet
      visible
      title="Add availability"
      confirmLabel="Add window"
      loading={add.isPending}
      onClose={onClose}
      onConfirm={async () => {
        setErrors(null);
        try {
          await add.mutateAsync({ start_at: range.start_at, end_at: range.end_at });
          toast.success('Availability added');
          onClose();
        } catch (e) {
          setErrors(formErrors(e));
        }
      }}
    >
      <View style={{ gap: spacing.md }}>
        <ChipRow
          label="Day"
          value={day}
          onChange={setDay}
          options={days.map((d) => ({ key: d, label: formatIstDayLabel(d) }))}
        />
        <ChipRow label="From" value={start} onChange={setStart} options={times} />
        <ChipRow label="Until" value={end} onChange={setEnd} options={times} />
        <AppText variant="caption" color="textMuted">
          {range.overnight ? 'Ends the next day. ' : ''}A window can be up to {maxHours} hours,
          within the next {horizonDays} days. Times are IST.
        </AppText>
        {errors ? (
          <Banner tone="danger" title={errors.message}>
            {Object.values(errors.fields).flat().join('\n') || undefined}
          </Banner>
        ) : null}
      </View>
    </ConfirmSheet>
  );
}

function RemoveWindowSheet({
  window: w,
  onClose,
}: {
  window: AvailabilityWindow | null;
  onClose: () => void;
}) {
  const remove = useRemoveWindow();
  const [error, setError] = useState<string | null>(null);
  const close = () => {
    setError(null);
    onClose();
  };
  return (
    <ConfirmSheet
      visible={w !== null}
      title="Remove this availability?"
      confirmLabel="Remove"
      danger
      loading={remove.isPending}
      onClose={close}
      onConfirm={async () => {
        if (!w) return;
        setError(null);
        try {
          await remove.mutateAsync(w.id);
          toast.success('Availability removed');
          close();
        } catch (e) {
          setError(formErrors(e).message);
        }
      }}
    >
      <View style={{ gap: 8 }}>
        <AppText color="textMuted">
          {w
            ? `${formatIstDayLabel(istDayKey(w.start_at))}: customers can no longer request ${formatIstTime(w.start_at)} – ${formatIstTime(w.end_at)}. Existing bookings are not affected.`
            : ''}
        </AppText>
        {error ? <Banner tone="danger" title={error} /> : null}
      </View>
    </ConfirmSheet>
  );
}
