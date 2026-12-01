import { TriangleAlert } from 'lucide-react-native';
import type { ViewStyle } from 'react-native';

import { Button } from './Button';

/** The red outlined "SOS · End early for safety" button shown on every active booking. */
export function SafetyButton({
  onPress,
  loading,
  disabled,
  testID,
  style,
}: {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
}) {
  return (
    <Button
      testID={testID}
      title="SOS · End early for safety"
      accessibilityLabel="End early for safety"
      accessibilityHint="Stops the booking now and alerts our safety team"
      variant="danger"
      icon={TriangleAlert}
      loading={loading}
      disabled={disabled}
      onPress={onPress}
      style={style}
    />
  );
}
