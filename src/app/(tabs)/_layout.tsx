import { Tabs } from 'expo-router';
import { CalendarDays, Sparkle, User } from 'lucide-react-native';

import { tabIcon, tabScreenOptions } from '@/components/TabBar';
import { useTheme } from '@/theme/theme';

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs screenOptions={tabScreenOptions(theme)}>
      <Tabs.Screen
        name="discover"
        options={{ title: 'Discover', headerShown: false, tabBarIcon: tabIcon(Sparkle) }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Bookings',
          headerTitle: 'My bookings',
          tabBarIcon: tabIcon(CalendarDays),
        }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon(User) }} />
    </Tabs>
  );
}
