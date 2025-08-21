import { FlashList, ListRenderItem } from '@shopify/flash-list';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, View, StyleSheet, TouchableOpacity, Alert, Image } from 'react-native';
import { useAuth } from '../../stores';
import { useTodosInfinite, useToggleTodo } from '../../features/todos/hooks';
import type { Todo } from '../../features/todos/types';

const Row = React.memo(function Row({ item, onToggle }: { item: Todo; onToggle: (id: string, done: boolean) => void }) {
  const [imageError, setImageError] = useState(false);

  const formatDueDate = useMemo(() => {
    // For now, generate a fake due date based on item ID
    const baseDate = new Date();
    const dayOffset = (item.id.length * 3) % 14; // 0-13 days from now
    const dueDate = new Date(baseDate.getTime() + dayOffset * 24 * 60 * 60 * 1000);
    
    const today = new Date();
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays < 0) return 'Overdue';
    if (diffDays < 7) return `${diffDays} days`;
    return dueDate.toLocaleDateString();
  }, [item.id]);

  const isOverdue = formatDueDate === 'Overdue';
  const isToday = formatDueDate === 'Today';

  // Generate fallback thumbnail color and initial
  const thumbnailColor = useMemo(() => {
    const colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#feca57', '#ff9ff3', '#54a0ff'];
    let hash = 0;
    for (let i = 0; i < item.id.length; i++) {
      hash = item.id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }, [item.id]);

  const imageUri = `http://localhost:3000/assets/${item.id}`;

  const renderThumbnail = () => {
    if (imageError) {
      // Fallback to colored thumbnail with initial
      return (
        <View style={[rowStyles.thumbnail, { backgroundColor: thumbnailColor }]}>
          <Text style={rowStyles.thumbnailText}>
            {item.title.charAt(0).toUpperCase()}
          </Text>
        </View>
      );
    }

    return (
      <Image
        source={{ uri: imageUri }}
        style={rowStyles.thumbnail}
        onError={() => setImageError(true)}
        onLoad={() => setImageError(false)}
      />
    );
  };

  return (
    <Pressable onPress={() => onToggle(item.id, !item.done)} style={rowStyles.container}>
      <View style={rowStyles.content}>
        {/* Thumbnail - either image from API or fallback */}
        {renderThumbnail()}

        {/* Main Content */}
        <View style={rowStyles.mainContent}>
          <View style={rowStyles.titleRow}>
            <Text numberOfLines={2} style={[rowStyles.title, item.done && rowStyles.titleCompleted]}>
              {item.title}
            </Text>
            {/* Custom Checkbox */}
            <View style={[rowStyles.checkbox, item.done && rowStyles.checkboxCompleted]}>
              {item.done && <Text style={rowStyles.checkmark}>✓</Text>}
            </View>
          </View>
          
          {/* Due Date */}
          <View style={rowStyles.dateRow}>
            <Text style={[
              rowStyles.dueDate,
              isOverdue && rowStyles.overdue,
              isToday && rowStyles.today
            ]}>
              Due: {formatDueDate}
            </Text>
            {isOverdue && <Text style={rowStyles.overdueIcon}>⚠️</Text>}
          </View>
        </View>
      </View>
    </Pressable>
  );
});

const rowStyles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  content: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'flex-start',
  },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden', // Ensures image respects border radius
  },
  thumbnailText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  mainContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
    lineHeight: 22,
    marginRight: 12,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: '#6c757d',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#dee2e6',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  checkboxCompleted: {
    backgroundColor: '#28a745',
    borderColor: '#28a745',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dueDate: {
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '500',
  },
  overdue: {
    color: '#dc3545',
    fontWeight: '600',
  },
  today: {
    color: '#fd7e14',
    fontWeight: '600',
  },
  overdueIcon: {
    marginLeft: 6,
    fontSize: 14,
  },
});

export default function TodoList({ filter }: { filter?: { status?: 'open'|'done' } }) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, isRefetching } = useTodosInfinite(filter ?? {});
  const { mutate: toggle } = useToggleTodo();
  const { user, signOut } = useAuth();

  const flat: Todo[] = useMemo(
    () => data?.pages.flatMap(p => p.data) ?? [],
    [data]
  );

  console.log('TodoList render state:', {
    totalItems: flat.length,
    hasNextPage,
    isFetchingNextPage,
    isRefetching,
    pageCount: data?.pages?.length || 0
  });

  const renderItem: ListRenderItem<Todo> = useCallback(
    ({ item }) => <Row item={item} onToggle={(id, done) => toggle({ id, done })} />,
    [toggle]
  );

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleEndReached = useCallback(() => {
    console.log('FlashList onEndReached called', { hasNextPage, isFetchingNextPage });
    if (hasNextPage && !isFetchingNextPage) {
      console.log('Fetching next page...');
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: signOut },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.userNameText}>{user?.name || 'User'}</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Todo List */}
      <FlashList
        data={flat}
        renderItem={renderItem}
        keyExtractor={(t) => t.id}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.3}
        refreshing={isRefetching}
        onRefresh={handleRefresh}
        // If you're on FlashList v1: uncomment the estimate(s) to speed initial layout
        // estimatedItemSize={52}
        // overrideItemLayout={(layout, _item, _index) => { layout.size = 52; }}
        // If you're on FlashList v2 (JS-only), estimates are not required.
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 60, // Account for status bar
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  userInfo: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 14,
    color: '#6c757d',
  },
  userNameText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
  },
  logoutButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#dc3545',
    borderRadius: 8,
  },
  logoutButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
});