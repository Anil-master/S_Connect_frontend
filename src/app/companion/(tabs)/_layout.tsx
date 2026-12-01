import { Redirect, Tabs } from 'expo-router';
import { Calendar, IndianRupee, List, MessageSquare, User } from 'lucide-react-native';

import { useCompanionBookings } from '@/api/companionHooks';
import { useSignedInUser } from '@/auth/session';
import { tabIcon, tabScreenOptions } from '@/components/TabBar';
import { useTheme } from '@/theme/theme';

/** Companion mode: its own tab bar. Only for users whose token carries the companion role. */
export default function CompanionTabsLayout() {
  const theme = useTheme();
  const { isCompanion, mode } = useSignedInUser();
  const bookings = useCompanionBookings(isCompanion);
  const newRequests = (bookings.data ?? []).filter((b) => b.status === 'REQUESTED').length;

  if (!isCompanion || mode !== 'companion') return <Redirect href="/discover" />;
  return (
    <Tabs screenOptions={tabScreenOptions(theme)}>
      <Tabs.Screen
        name="requests"
        options={{
          title: 'Requests',
          headerShown: false,
          tabBarIcon: tabIcon(MessageSquare),
          tabBarBadge: newRequests > 0 ? newRequests : undefined,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: tabIcon(Calendar),
        }}
      />
      <Tabs.Screen
        name="listings"
        options={{
          title: 'Listings',
          tabBarIcon: tabIcon(List),
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: 'Earnings',
          tabBarIcon: tabIcon(IndianRupee),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: tabIcon(User),
        }}
      />
    </Tabs>
  );
}
