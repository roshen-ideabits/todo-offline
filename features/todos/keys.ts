export const todosKeys = {
  all: ['todos'] as const,
  list: (filter: { status?: 'open' | 'done' }) => [...todosKeys.all, 'list', filter] as const,
};