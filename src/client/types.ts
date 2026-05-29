export type Status = 'todo' | 'in_progress' | 'done';

export interface Task {
  id: number;
  title: string;
  description: string;
  status: Status;
  priority_id: number;
  category_id: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  priority_name: string;
  priority_color: string;
  priority_level: number;
  category_name: string;
  category_color: string;
}

export interface Comment {
  id: number;
  task_id: number;
  content: string;
  author: string;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  color: string;
}

export interface Priority {
  id: number;
  name: string;
  level: number;
  color: string;
}

export interface TaskFormData {
  title: string;
  description: string;
  priority_id: number;
  category_id: number;
  due_date: string;
  status: string;
}

export interface DragDropState {
  dragOverColumn: Status | null;
  isDragging: boolean;
  draggedTaskId: number | null;
}

export interface NotificationState {
  message: string;
  type: 'error' | 'success';
  id: number; // for key-based re-render on repeated errors
}

export const COLUMN_CONFIG: Record<
  Status,
  {
    title: string;
    accentColor: string;
    glowColor: string;
  }
> = {
  todo: { title: 'A Fazer', accentColor: 'border-surface-400', glowColor: 'ring-surface-400/30' },
  in_progress: {
    title: 'Em Progresso',
    accentColor: 'border-accent-secondary',
    glowColor: 'ring-accent-secondary/30',
  },
  done: {
    title: 'Concluída',
    accentColor: 'border-accent-primary',
    glowColor: 'ring-accent-primary/30',
  },
};
