import React from 'react';
import { Redirect, useRootNavigationState } from 'expo-router';
import { useAuth } from '@/stores';

export default function Index() {
  const { token } = useAuth(); // add isRestoring if you hydrate token async
  const navState = useRootNavigationState();

  console.log('Index rendered with token:', token);

  // Wait until navigation is ready (prevents flicker) and auth store is hydrated

  if (!token) return <Redirect href="/auth/login" />;
  return <Redirect href="/(tabs)" />;
}