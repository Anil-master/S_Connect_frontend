/**
 * Web fallback: react-native-maps has no web support. Lets the user use their current location or
 * the companion's area as the pin; the text label carries the exact place.
 */
import * as Location from 'expo-location';
import { useState } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';
import { Button } from './Button';

export type LatLng = { lat: number; lng: number };

/** Wording, so the picker serves both the meeting place and the companion's approximate area. */
export type MapPickerCopy = {
  emptyHint?: string;
  placedHint?: string;
  mapLabel?: string;
  /** Web: intro text and the label of the "use the default point" button. */
  webHint?: string;
  centerLabel?: string;
};

export function MapPicker({
  center,
  value,
  onChange,
  copy = {},
}: {
  center: LatLng;
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  copy?: MapPickerCopy;
}) {
  const { colors, radii, spacing } = useTheme();
  const [busy, setBusy] = useState(false);
  const useMine = async () => {
    setBusy(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({});
        onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      }
    } finally {
      setBusy(false);
    }
  };
  return (
    <View
      style={{
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radii.md,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <AppText variant="caption" color="textMuted">
        {copy.webHint ??
          'The map pin is available in the phone app. On web, choose a point below; the place name above tells your companion exactly where to meet.'}
      </AppText>
      <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
        <Button
          compact
          variant="secondary"
          title={copy.centerLabel ?? "Companion's area"}
          onPress={() => onChange(center)}
        />
        <Button compact variant="secondary" title="My location" loading={busy} onPress={useMine} />
      </View>
      {value ? (
        <AppText variant="caption">
          Pin: {value.lat.toFixed(4)}, {value.lng.toFixed(4)}
        </AppText>
      ) : null}
    </View>
  );
}
