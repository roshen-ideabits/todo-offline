import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createTodo, fetchTodosPage, toggleTodo } from './api';
import { todosKeys } from './keys';
import type { Todo } from './types';

export function useTodosInfinite(filter: { status?: 'open'|'done' }) {
  return useInfiniteQuery({
    queryKey: todosKeys.list(filter),
    queryFn: ({ pageParam }: { pageParam: string | null }) => fetchTodosPage(filter, pageParam),
    getNextPageParam: (lastPage) => {
      console.log('getNextPageParam called with:', {
        nextCursor: lastPage.nextCursor,
        hasMore: lastPage.hasMore,
        dataLength: lastPage.data.length
      });
      // Only return nextCursor if hasMore is true and we have a cursor
      return lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined;
    },
    initialPageParam: null,
    // Increase maxPages or remove it to allow more pages in memory
    maxPages: 20,
  });
}

export function useToggleTodo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => toggleTodo(id, done),
    onMutate: async ({ id, done }) => {
      const key = todosKeys.all;
      await qc.cancelQueries({ queryKey: key, exact: false });
      const prev = qc.getQueriesData<{ pages: { items: Todo[] }[] }>({ queryKey: key });
      // optimistic: flip in all loaded pages
      prev.forEach(([qk, data]) => {
        if (!data) return;
        qc.setQueryData(qk, {
          ...data,
          pages: data.pages.map(p => ({ ...p, items: p.items.map(t => t.id === id ? { ...t, done } : t) })),
        });
      });
      return { prev };
    },
    onError: (_e, _vars, ctx) => {
      ctx?.prev?.forEach(([qk, data]) => qc.setQueryData(qk, data));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: todosKeys.all }),
  });
}

export function useCreateTodo() {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ['todo', 'create'],
    mutationFn: ({ title }: { title: string }) => createTodo({ title }),
    onMutate: async ({ title }) => {
      const tempId = `temp-${Date.now()}`;
      const pending: Todo = { id: tempId, title, done: false, updatedAt: new Date().toISOString() };

      const queries = qc.getQueriesData<{ pages: { items: Todo[] }[] }>({ queryKey: todosKeys.all });
      await Promise.all(queries.map(([qk]) => qc.cancelQueries({ queryKey: qk as any })));

      const snapshots = queries.map(([qk, data]) => {
        if (!data) return [qk, data] as const;
        // Insert at top of first page
        const [first, ...rest] = data.pages;
        const updated = [{ ...first, items: [pending, ...first.items] }, ...rest];
        qc.setQueryData(qk, { ...data, pages: updated });
        return [qk, data] as const;
      });

      return { snapshots, tempId };
    },
    onError: (_e, _vars, ctx) => {
      ctx?.snapshots?.forEach(([qk, data]) => qc.setQueryData(qk, data));
    },
    onSuccess: (serverTodo, _vars, ctx) => {
      // Replace temp with real id across pages
      const queries = qc.getQueriesData<{ pages: { items: Todo[] }[] }>({ queryKey: todosKeys.all });
      queries.forEach(([qk, data]) => {
        if (!data) return;
        qc.setQueryData(qk, {
          ...data,
          pages: data.pages.map(p => ({
            ...p,
            items: p.items.map(t => (t.id === ctx?.tempId ? serverTodo : t)),
          })),
        });
      });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: todosKeys.all }),
  });
}