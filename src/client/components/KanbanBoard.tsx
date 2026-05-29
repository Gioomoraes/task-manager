import { useState, useCallback } from 'react';
import type { Task, Status } from '../types';
import { COLUMN_CONFIG } from '../types';
import TaskCard from './TaskCard';
import { StatusAnnouncer } from './StatusAnnouncer';
import Notification from './Notification';
import { useDragDrop } from '../hooks/useDragDrop';
import { useTouchDrag } from '../hooks/useTouchDrag';
import { updateTaskStatus } from '../api';
import { ListChecks, Spinner, CheckCircle } from '@phosphor-icons/react';

interface KanbanBoardProps {
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
  notification: { message: string; type: 'error' | 'success' } | null;
  onDismissNotification: () => void;
  onError: (message: string) => void;
  onStatusChange: (task: Task, status: string) => void;
  onViewDetails: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

const COLUMN_ICONS: Record<Status, React.ReactNode> = {
  todo: <ListChecks size={18} weight="bold" className="text-surface-200" />,
  in_progress: <Spinner size={18} weight="bold" className="text-accent-secondary" />,
  done: <CheckCircle size={18} weight="bold" className="text-accent-primary" />,
};

const STATUSES: Status[] = ['todo', 'in_progress', 'done'];

export default function KanbanBoard({
  tasks,
  onTasksChange,
  notification,
  onDismissNotification,
  onError,
  onStatusChange,
  onViewDetails,
  onEdit,
  onDelete,
}: KanbanBoardProps) {
  const [announcement, setAnnouncement] = useState<string | null>(null);

  const { dragOverColumn, handleDragOver, handleDragLeave, handleDrop } = useDragDrop({
    tasks,
    onTasksChange,
    onError,
    onStatusAnnounce: (message) => {
      setAnnouncement(message);
    },
  });

  const handleTouchDrop = useCallback(
    (taskId: number, targetStatus: Status) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task || task.status === targetStatus) return;

      // Save pre-drop state for rollback
      const preDrop = [...tasks];

      // Optimistic update
      const optimisticTasks = tasks.map((t) =>
        t.id === taskId ? { ...t, status: targetStatus } : t,
      );
      onTasksChange(optimisticTasks);

      // API call with 10s timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000);

      updateTaskStatus(taskId, targetStatus, controller.signal)
        .then((updatedTask) => {
          clearTimeout(timeoutId);
          // Use functional approach - get latest tasks from optimistic state
          const confirmed = optimisticTasks.map((t) => (t.id === taskId ? updatedTask : t));
          onTasksChange(confirmed);
          const columnName = COLUMN_CONFIG[targetStatus].title;
          setAnnouncement(`${task.title} movida para ${columnName}`);
        })
        .catch((error) => {
          clearTimeout(timeoutId);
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
    [tasks, onTasksChange, onError],
  );

  const {
    touchDragTaskId,
    touchDragOverColumn,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
  } = useTouchDrag({
    tasks,
    onDrop: handleTouchDrop,
  });

  const tasksByStatus: Record<Status, Task[]> = {
    todo: tasks.filter((t) => t.status === 'todo'),
    in_progress: tasks.filter((t) => t.status === 'in_progress'),
    done: tasks.filter((t) => t.status === 'done'),
  };

  const isColumnHighlighted = (status: Status) =>
    dragOverColumn === status || touchDragOverColumn === status;

  return (
    <>
      <StatusAnnouncer announcement={announcement} />

      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onDismiss={onDismissNotification}
        />
      )}

      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-fade-in"
        role="group"
        aria-label="Quadro Kanban de tarefas"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        {STATUSES.map((status, index) => {
          const config = COLUMN_CONFIG[status];
          const columnTasks = tasksByStatus[status];
          const highlighted = isColumnHighlighted(status);

          return (
            <section
              key={status}
              data-status={status}
              aria-label={`Coluna ${config.title}, ${columnTasks.length} ${columnTasks.length === 1 ? 'tarefa' : 'tarefas'}`}
              className={`flex flex-col rounded-2xl transition-all duration-300 ${
                highlighted ? `ring-2 ${config.glowColor} bg-surface-700/30` : ''
              }`}
              style={{ animationDelay: `${index * 0.1}s` }}
              onDragOver={(e) => handleDragOver(e, status)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, status)}
            >
              {/* Column header */}
              <div
                className={`flex items-center justify-between px-4 py-3 rounded-xl bg-surface-800/80 border border-surface-600/50 mb-4 border-l-2 ${config.accentColor}`}
              >
                <div className="flex items-center gap-2.5">
                  <span aria-hidden="true">{COLUMN_ICONS[status]}</span>
                  <h2 className="font-semibold text-surface-100 text-sm">{config.title}</h2>
                </div>
                <span
                  className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-surface-600/80 text-surface-200"
                  aria-label={`${columnTasks.length} ${columnTasks.length === 1 ? 'tarefa' : 'tarefas'}`}
                >
                  {columnTasks.length}
                </span>
              </div>

              {/* Cards container */}
              <div
                className="flex flex-col gap-3 flex-1 min-h-[140px] stagger-children"
                role="list"
                aria-label={`Tarefas em ${config.title}`}
              >
                {columnTasks.length === 0 ? (
                  <div
                    role="listitem"
                    aria-live="polite"
                    aria-atomic="true"
                    className={`flex items-center justify-center py-14 text-surface-400 text-sm border border-dashed rounded-xl transition-all duration-300 ${
                      highlighted
                        ? 'border-accent-primary/50 bg-accent-primary/5 text-accent-primary'
                        : 'border-surface-600/50'
                    }`}
                  >
                    {highlighted ? 'Solte aqui' : 'Nenhuma tarefa'}
                  </div>
                ) : (
                  columnTasks.map((task) => (
                    <div
                      key={task.id}
                      role="listitem"
                      data-task-id={task.id}
                      className={touchDragTaskId === task.id ? 'opacity-50' : ''}
                      onPointerDown={(e) => handlePointerDown(e, task.id)}
                    >
                      <TaskCard
                        task={task}
                        onViewDetails={onViewDetails}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onStatusChange={onStatusChange}
                      />
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
