import React, { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import {
    QueryClient,
    focusManager,
    onlineManager,
} from '@tanstack/react-query';
import {
    PersistQueryClientProvider,
} from '@tanstack/react-query-persist-client';
import { AppState } from 'react-native';



export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            networkMode: 'offlineFirst',
            staleTime: 1000 * 60 * 5, // 5 minutes
            gcTime: 1000 * 60 * 60, // 1 hour
            refetchOnReconnect: true,
        }, mutations: {
            networkMode: 'offlineFirst',
            retry: 3
        }
    }
});

onlineManager.setEventListener(setOnline => {
  const unsub = NetInfo.addEventListener(state => setOnline(!!state.isConnected));
  return () => unsub();
});

focusManager.setEventListener(handleFocus => {
  const sub = AppState.addEventListener('change', s => {
    if (s === 'active') handleFocus();
  });
  return () => sub.remove();
});

const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'tanstack-cache',
  throttleTime: 1000,
});

export function WithQuery({ children }: { children: React.ReactNode }) {
  // Make sure paused offline mutations resume on app start
  useEffect(() => {
    queryClient.resumePausedMutations();
  }, []);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        dehydrateOptions: { shouldDehydrateMutation: () => true },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}