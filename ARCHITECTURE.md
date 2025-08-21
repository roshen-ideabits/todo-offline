# Todo Offline - Expo Boilerplate Architecture

This document provides a comprehensive overview of the libraries, coding structure, and architectural decisions for this Expo-based React Native boilerplate project. This boilerplate is designed for building offline-first applications with modern React Native patterns.

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Core Libraries & Architecture](#core-libraries--architecture)
  - [State Management](#state-management)
  - [Authentication](#authentication)
  - [API & Data Fetching](#api--data-fetching)
  - [Routing](#routing)
  - [List Components](#list-components)
- [Key Features](#key-features)
- [Development Guidelines](#development-guidelines)
- [Getting Started](#getting-started)

## Overview

This boilerplate provides a production-ready foundation for building offline-first React Native applications using Expo. It implements modern patterns for state management, authentication, data fetching, and UI components with a focus on performance and developer experience.

## Tech Stack

### Core Framework
- **Expo SDK 53** - React Native framework for cross-platform development
- **React Native 0.79.5** - Core mobile framework
- **TypeScript** - Type safety and better developer experience
- **Expo Router 5.1.4** - File-based routing system

### State Management
- **Zustand 5.0.7** - Lightweight state management with persistence
- **Immer 10.1.1** - Immutable state updates

### Data Fetching & Caching
- **TanStack Query (React Query) 5.85.3** - Server state management with offline support
- **Axios 1.11.0** - HTTP client for API requests
- **AsyncStorage** - Local data persistence
- **NetInfo** - Network connectivity detection

### UI & Performance
- **Shopify FlashList 1.7.6** - High-performance list component
- **React Native Reanimated 3.17.4** - Advanced animations
- **Expo Symbols** - Native symbol icons

### Security & Storage
- **Expo Secure Store** - Encrypted storage for sensitive data
- **AsyncStorage** - General purpose local storage

### Form Handling
- **React Hook Form 7.62.0** - Performant form library
- **Zod 4.0.17** - Schema validation
- **Hookform Resolvers** - Form validation integration

## Project Structure

```
todo-offline/
├── api/                    # API configuration and setup
│   ├── client.tsx         # Axios client with auth interceptors
│   ├── queryClient.tsx    # TanStack Query configuration
│   └── index.ts           # API exports
├── app/                   # Expo Router pages (file-based routing)
│   ├── _layout.tsx        # Root layout with providers
│   ├── index.tsx          # Landing/redirect page
│   ├── login.tsx          # Login screen
│   ├── register.tsx       # Registration screen
│   ├── (tabs)/           # Tab-based navigation
│   │   ├── _layout.tsx   # Tab layout
│   │   ├── index.tsx     # Home/todo list screen
│   │   └── explore.tsx   # Secondary tab screen
│   └── auth/             # Auth-specific screens
├── components/           # Reusable UI components
│   ├── ui/              # Base UI components
│   └── [themed-components] # App-specific components
├── features/            # Feature-based modules
│   └── todos/          # Todo feature module
│       ├── api.ts      # Todo API functions
│       ├── hooks.ts    # Todo-specific React Query hooks
│       ├── keys.ts     # Query key factory
│       └── types.ts    # TypeScript types
├── stores/             # Global state management
│   ├── auth.store.ts   # Authentication state (Zustand + SecureStore)
│   └── index.ts        # Store exports
├── hooks/              # Custom React hooks
├── constants/          # App constants and configuration
└── assets/            # Static assets (images, fonts)
```

## Core Libraries & Architecture

### State Management

#### Zustand with Persistence
```typescript
// stores/auth.store.ts
export const useAuth = create<State & Actions>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      signIn: (token, user) => set({ token, user }),
      signOut: () => set({ token: null, user: null }),
    }),
    {
      name: 'auth',
      storage: createJSONStorage(() => secureStoreStorage),
    }
  )
);
```

**Key Features:**
- **Lightweight**: Minimal boilerplate compared to Redux
- **Persistent**: Automatically syncs with SecureStore for sensitive data
- **Type-safe**: Full TypeScript support
- **Devtools**: Built-in debugging capabilities

**Usage Pattern:**
- Global state for user authentication
- Feature-specific stores can be added as needed
- Immer integration for complex state updates

### Authentication

#### Secure Token Management
```typescript
// Expo SecureStore integration
const secureStoreStorage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
};
```

**Security Features:**
- **Encrypted Storage**: Tokens stored in device keychain/keystore
- **Automatic Persistence**: State survives app restarts
- **Interceptor Integration**: Axios automatically includes auth headers
- **Logout Handling**: Secure cleanup of sensitive data

**Authentication Flow:**
1. User logs in → Token stored in SecureStore
2. Axios interceptor adds Authorization header
3. App state updates trigger navigation changes
4. Logout clears both memory and secure storage

### API & Data Fetching

#### TanStack Query with Offline Support
```typescript
// api/queryClient.tsx
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: 'offlineFirst',
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 60,   // 1 hour
      refetchOnReconnect: true,
    },
    mutations: {
      networkMode: 'offlineFirst',
      retry: 3
    }
  }
});
```

**Offline-First Features:**
- **Persistent Cache**: Queries cached in AsyncStorage
- **Network Detection**: Automatically pauses/resumes based on connectivity
- **Optimistic Updates**: UI updates immediately, syncs when online
- **Background Sync**: Queued mutations execute when connection restored
- **App State Management**: Refetches on app focus

**Query Key Factory Pattern:**
```typescript
// features/todos/keys.ts
export const todosKeys = {
  all: ['todos'] as const,
  lists: () => [...todosKeys.all, 'list'] as const,
  list: (filters: any) => [...todosKeys.lists(), filters] as const,
  details: () => [...todosKeys.all, 'detail'] as const,
  detail: (id: string) => [...todosKeys.details(), id] as const,
};
```

#### Feature-Based API Organization
```typescript
// features/todos/hooks.ts
export function useTodosInfinite(filter: { status?: 'open'|'done' }) {
  return useInfiniteQuery({
    queryKey: todosKeys.list(filter),
    queryFn: ({ pageParam }) => fetchTodosPage(filter, pageParam),
    getNextPageParam: (lastPage) => 
      lastPage.hasMore ? lastPage.nextCursor : undefined,
    initialPageParam: null,
  });
}
```

### Routing

#### Expo Router (File-Based)
```typescript
// app/_layout.tsx
export default function RootLayout() {
  const { token } = useAuth();
  
  return (
    <WithQuery>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }} />
      </ThemeProvider>
    </WithQuery>
  );
}
```

**Routing Features:**
- **File-Based**: Routes automatically generated from file structure
- **Type-Safe Navigation**: TypeScript support for route parameters
- **Nested Layouts**: Tab navigation with shared layouts
- **Deep Linking**: Built-in support for URL schemes
- **Authentication Guards**: Conditional rendering based on auth state

**Route Structure:**
- `app/(tabs)/` - Tab-based navigation
- `app/auth/` - Authentication screens
- `app/_layout.tsx` - Root layout with providers
- Dynamic routes supported with `[param].tsx` syntax

### List Components

#### Shopify FlashList Integration
```typescript
// app/(tabs)/index.tsx
<FlashList
  data={flatData}
  renderItem={renderItem}
  estimatedItemSize={80}
  onEndReached={loadMore}
  onEndReachedThreshold={0.8}
  refreshing={isRefetching}
  onRefresh={refetch}
  keyExtractor={(item) => item.id}
/>
```

**FlashList Advantages:**
- **Performance**: 10x better performance than FlatList for large datasets
- **Memory Efficient**: Automatic memory management
- **Smooth Scrolling**: 60fps scrolling even with complex items
- **Infinite Scroll**: Built-in pagination support
- **Pull-to-Refresh**: Native refresh functionality

**Optimization Patterns:**
- **Memoized Rows**: React.memo for list items
- **Estimated Item Size**: Improves initial render performance
- **Key Extraction**: Stable keys for efficient re-renders
- **Lazy Loading**: Images and heavy components loaded on demand

## Key Features

### 🔄 Offline-First Architecture
- **Persistent Queries**: Data cached locally with AsyncStorage
- **Optimistic Updates**: Immediate UI feedback with background sync
- **Network Detection**: Automatic pause/resume based on connectivity
- **Queue Management**: Failed mutations automatically retry

### 🔐 Secure Authentication
- **Encrypted Storage**: Tokens stored in device keychain
- **Automatic Headers**: Axios interceptors handle auth seamlessly
- **State Persistence**: Login state survives app restarts
- **Secure Logout**: Complete cleanup of sensitive data

### 🚀 Performance Optimized
- **FlashList**: High-performance list rendering
- **Query Caching**: Intelligent data caching and invalidation
- **Memoization**: Optimized re-renders with React.memo
- **Lazy Loading**: Components and data loaded on demand

### 📱 Cross-Platform Ready
- **Expo SDK**: Consistent behavior across iOS/Android/Web
- **Responsive Design**: Adaptive layouts for different screen sizes
- **Platform APIs**: Access to native device features
- **Hot Reloading**: Fast development iteration

### 🛠 Developer Experience
- **TypeScript**: Full type safety across the codebase
- **ESLint**: Code quality and consistency
- **File-Based Routing**: Intuitive navigation structure
- **Feature Modules**: Organized code by functionality

## Development Guidelines

### Code Organization
1. **Feature-First Structure**: Group related files by feature/domain
2. **Barrel Exports**: Use index.ts files for clean imports
3. **Type Safety**: Define TypeScript interfaces for all data structures
4. **Custom Hooks**: Extract reusable logic into custom hooks

### State Management Patterns
1. **Zustand for Global State**: Authentication, app settings, themes
2. **TanStack Query for Server State**: API data, caching, synchronization
3. **Local State for UI**: Component-specific state with useState
4. **Form State**: React Hook Form for complex forms

### Performance Best Practices
1. **Memoization**: Use React.memo for expensive components
2. **Query Optimization**: Implement proper cache invalidation
3. **List Optimization**: Use FlashList for large datasets
4. **Image Optimization**: Implement proper loading states and fallbacks

### Security Considerations
1. **Secure Storage**: Use SecureStore for sensitive data
2. **API Security**: Implement proper authentication headers
3. **Input Validation**: Validate all user inputs with Zod
4. **Error Handling**: Never expose sensitive information in error messages

## Getting Started

### Prerequisites
```bash
# Install dependencies
npm install

# iOS setup (macOS only)
npx pod-install

# Start development server
npx expo start
```

### Environment Setup
1. Configure your API base URL in `api/client.tsx`
2. Set up proper error boundaries for production
3. Configure app icons and splash screens
4. Set up push notifications if needed

### Key Files to Customize
- `api/client.tsx` - API base URL and interceptors
- `stores/auth.store.ts` - Authentication logic
- `constants/Colors.ts` - App theme and colors
- `app.json` - App configuration and metadata

This boilerplate provides a solid foundation for building modern, offline-capable React Native applications with excellent developer experience and production-ready patterns.
