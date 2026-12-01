/** Native map pin picker (react-native-maps, bundled in Expo Go). See MapPicker.web.tsx for web. */
import MapView, { Marker, type MapPressEvent } from 'react-native-maps';
import { View } from 'react-native';

import { useTheme } from '@/theme/theme';

import { AppText } from './AppText';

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
  const { radii, spacing } = useTheme();
  const onPress = (e: MapPressEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    onChange({ lat: latitude, lng: longitude });
  };
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ height: 220, borderRadius: radii.md, overflow: 'hidden' }}>
        <MapView
          style={{ flex: 1 }}
          initialRegion={{
            latitude: center.lat,
            longitude: center.lng,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
          onPress={onPress}
          accessibilityLabel={copy.mapLabel ?? 'Map. Tap to place the meeting pin.'}
        >
          {value ? (
            <Marker
              coordinate={{ latitude: value.lat, longitude: value.lng }}
              draggable
              onDragEnd={(e) =>
                onChange({
                  lat: e.nativeEvent.coordinate.latitude,
                  lng: e.nativeEvent.coordinate.longitude,
                })
              }
            />
          ) : null}
        </MapView>
      </View>
      <AppText variant="caption" color="textMuted">
        {value
          ? (copy.placedHint ?? 'Pin placed. Drag it or tap elsewhere to move it.')
          : (copy.emptyHint ?? 'Tap the map to drop a pin at a public meeting place.')}
      </AppText>
    </View>
  );
}
