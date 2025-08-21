// src/stores/auth.store.ts (Expo version)
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const secureStoreStorage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
};

type User = { id: string; name: string; email?: string };
type State = { token: string | null; user: User | null };
type Actions = { signIn: (t: string, u: User) => void; signOut: () => void };

export const useAuth = create<State & Actions>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      signIn: (token, user) => set({ token, user }),
      signOut: () => set({ token: null, user: null }),
    }),
    {
      name: 'auth', // SecureStore key
      storage: createJSONStorage(() => secureStoreStorage),
    }
  )
);