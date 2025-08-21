import { z } from 'zod';

export const TodoSchema = z.object({
  id: z.string(),
  title: z.string(),
  done: z.boolean(),
  updatedAt: z.string()
});
export type Todo = z.infer<typeof TodoSchema>;

export type Page<T> = { 
  data: T[]; 
  nextCursor?: string | null; 
  hasMore: boolean;
};