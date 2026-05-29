import { useState, useCallback, useRef } from 'react';
import { Task, Status, COLUMN_CONFIG } from '../types';
import { validateDragData } from '../utils/validateDragData';
import { updateTaskStatus } from '../api';

interface UseDragDropOptions {
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
  onError: (message: string) => void;
  onStatusAnnounce: (message: string) => void;
}

interface UseDragDropReturn {
  dragOverColumn: Status | null;
  handleDragOver: (e: React.DragEvent, status: Status) => void;
  handleDragLeave: (e: React.DragEvent) => void;
  handleDrop: (e: React.DragEvent, targetStatus: Status) => void;
}

export function useDragDrop({
  tasks,
  onTasksChange,
  onError,
  onStatusAnnounce,
}: UseDragDropOptions): UseDragDropReturn {
  const [dragOverColumn, setDragOverColumn] = useState<Status | null>(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  const handleDragOver = useCallback((e: React.DragEvent, status: Status) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(status);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    const relatedTarget = e.relatedTarget as Node | null;
    const currentTarget = e.currentTarget as Node;
    if (relatedTarget && currentTarget.contains(relatedTarget)) {
      return;
    }
    setDragOverColumn(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, targetStatus: Status) => {
      e.preventDefault();
      setDragOverColumn(null);

      const raw = e.dataTransfer.getData('text/plain');
      const currentTasks = tasksRef.current;
      const taskIds = new Set(currentTasks.map((t) => t.id));

      const result = validateDragData(raw, taskIds, targetStatus, currentTasks);
      if (!result.valid) return;

      const { taskId } = result;
      const task = currentTasks.find((t) => t.id === taskId);
      if (!task) return;

      // Save pre-drop state for rollback
      const preDrop = [...currentTasks];

      // Optimistic update
      const optimisticTasks = currentTasks.map((t) =>
        t.id === taskId ? { ...t, status: targetStatus } : t,
      );
      onTasksChange(optimisticTasks);

      // API call with 10s timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000);

      updateTaskStatus(taskId, targetStatus, controller.signal)
        .then((updatedTask) => {
          clearTimeout(timeoutId);
          // Confirm with server data
          const confirmed = tasksRef.current.map((t) => (t.id === taskId ? updatedTask : t));
          onTasksChange(confirmed);
          // Announce success
          const columnName = COLUMN_CONFIG[targetStatus].title;
          onStatusAnnounce(`${task.title} movida para ${columnName}`);
        })
        .catch((error) => {
          clearTimeout(timeoutId);
          // Revert to pre-drop state
          onTasksChange(preDrop);

          if (error instanceof DOMException && error.name === 'AbortError') {
            onError('Tempo esgotado. Tente novamente.');
          } else if (error instanceof TypeError) {
            onError('Erro de conexão. Verifique sua rede.');
          } else {
            onError('Falha ao mover tarefa. Tente novamente.');
          }
        });
    },
    [onTasksChange, onError, onStatusAnnounce],
  );

  return {
    dragOverColumn,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  };
}
