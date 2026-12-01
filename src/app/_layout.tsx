import { Fraunces_700Bold } from '@expo-google-fonts/fraunces/700Bold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createQueryClient, wireAppFocus } from '@/api/queryClient';
import { SessionProvider, useSession } from '@/auth/session';
import { ToastHost } from '@/components/Toast';
import { useTheme } from '@/theme/theme';

function RootNavigator() {
  const { state } = useSession();
  const theme = useTheme();
  const { colors } = theme;

  if (state.status === 'loading') {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  const signedIn = state.status === 'signedIn';
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.ink,
        headerTitleStyle: { color: colors.ink, fontFamily: theme.fonts.extrabold, fontSize: 17 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="verification" options={{ title: 'Verification' }} />
        <Stack.Screen name="companions/[id]" options={{ title: 'Profile', headerShown: false }} />
        <Stack.Screen name="book/[companionId]" options={{ title: 'Request a booking' }} />
        <Stack.Screen
          name="book/summary/[id]"
          options={{ title: 'Request sent', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen name="bookings/[id]" options={{ title: 'Booking', headerShown: false }} />

        {/* Becoming a companion */}
        <Stack.Screen name="apply/index" options={{ title: 'Become a companion' }} />
        <Stack.Screen name="apply/status" options={{ title: 'Your application' }} />
        <Stack.Screen name="apply/policy/[key]" options={{ title: 'Policy' }} />

        {/* Companion mode */}
        <Stack.Screen name="companion/(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="companion/booking/[id]"
          options={{ title: 'Booking', headerShown: false }}
        />
        <Stack.Screen
          name="companion/check-in/[id]"
          options={{ title: 'Start code', presentation: 'fullScreenModal' }}
        />
        <Stack.Screen name="companion/listing/[id]" options={{ title: 'Listing' }} />
        <Stack.Screen name="companion/public-profile" options={{ title: 'Public profile' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  useEffect(wireAppFocus, []);
  // Text renders in the platform font until these load; never block the app on a font error.
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const { colors } = useTheme();
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <StatusBar style="dark" />
          <RootNavigator />
          <ToastHost />
        </SessionProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
