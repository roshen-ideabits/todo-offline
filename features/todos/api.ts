import { api } from '../../api/client';
import { Page, Todo } from './types';

export async function fetchTodosPage(
  filter: { status?: 'open'|'done' },
  cursor: string | null
): Promise<Page<Todo>> {
  console.log('fetchTodosPage called with:', { filter, cursor });
  const res = await api.get('/todos', { params: { ...filter, cursor, limit: 50 } });

  console.log('Fetched todos page response:', {
    dataLength: res.data.data?.length,
    nextCursor: res.data.nextCursor,
    hasMore: res.data.hasMore
  });
  return res.data; // { data, nextCursor, hasMore }
}

export async function createTodo(input: { title: string }) {
  const res = await api.post('/todos', input);
  return res.data as Todo;
}

export async function toggleTodo(id: string, done: boolean) {
  const res = await api.patch(`/todos/${id}`, { done });
  return res.data as Todo;
}