import React from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { WithQuery } from '@/api';
import { useColorScheme } from '@/hooks/useColorScheme';
import { useAuth } from '@/stores';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { token } = useAuth();
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  return (
    <WithQuery>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }} />
        {/* <Stack>
          {token ? (
            // User is authenticated - show main app
            <>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="+not-found" />
            </>
          ) : (
            // User is not authenticated - show auth screens
            <>
              <Stack.Screen name="login" options={{ headerShown: false }} />
              <Stack.Screen name="register" options={{ headerShown: false }} />
            </>
          )}
        </Stack> */}
        <StatusBar style="auto" />
      </ThemeProvider>
    </WithQuery>
  );
}
