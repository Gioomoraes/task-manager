import type { Task, Comment, Category, Priority, TaskFormData } from './types';

const BASE = '/api';

export async function fetchTasks(): Promise<Task[]> {
  const res = await fetch(`${BASE}/tasks`);
  return res.json();
}

export async function fetchTask(id: number): Promise<Task> {
  const res = await fetch(`${BASE}/tasks/${id}`);
  return res.json();
}

export async function createTask(data: TaskFormData): Promise<Task> {
  const res = await fetch(`${BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function updateTask(id: number, data: TaskFormData): Promise<Task> {
  const res = await fetch(`${BASE}/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return res.json();
}

export async function updateTaskStatus(
  id: number,
  status: string,
  signal?: AbortSignal,
): Promise<Task> {
  const res = await fetch(`${BASE}/tasks/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Status update failed: ${res.status}`);
  }
  return res.json();
}

export async function deleteTask(id: number): Promise<void> {
  await fetch(`${BASE}/tasks/${id}`, { method: 'DELETE' });
}

export async function fetchComments(taskId: number): Promise<Comment[]> {
  const res = await fetch(`${BASE}/comments/task/${taskId}`);
  return res.json();
}

export async function createComment(
  taskId: number,
  content: string,
  author?: string,
): Promise<Comment> {
  const res = await fetch(`${BASE}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task_id: taskId, content, author: author || 'Usuário' }),
  });
  return res.json();
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await fetch(`${BASE}/categories`);
  return res.json();
}

export async function fetchPriorities(): Promise<Priority[]> {
  const res = await fetch(`${BASE}/priorities`);
  return res.json();
}
