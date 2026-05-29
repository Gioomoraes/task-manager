import { Status, Task } from '../types';

export function validateDragData(
  raw: string | undefined,
  taskIds: Set<number>,
  targetStatus: Status,
  tasks: Task[],
): { valid: false } | { valid: true; taskId: number } {
  // 1. Must have data
  if (raw === undefined || raw === null) return { valid: false };

  // 2. Must not be empty or whitespace-only
  if (raw.trim() === '') return { valid: false };

  // 3. Must parse as a positive integer
  const parsed = parseInt(raw, 10);
  if (isNaN(parsed) || parsed <= 0 || String(parsed) !== raw.trim()) return { valid: false };

  // 4. Must match a known task
  if (!taskIds.has(parsed)) return { valid: false };

  // 5. Must not already be in target column
  const task = tasks.find((t) => t.id === parsed);
  if (!task || task.status === targetStatus) return { valid: false };

  return { valid: true, taskId: parsed };
}
