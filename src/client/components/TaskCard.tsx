import { useState } from 'react';
import type { Task } from '../types';
import {
  CalendarBlank,
  PencilSimple,
  Trash,
  ArrowRight,
  ArrowLeft,
  Tag,
  Flag,
  DotsSixVertical,
  Warning,
  Fire,
  Lightning,
  Leaf,
} from '@phosphor-icons/react';

interface TaskCardProps {
  task: Task;
  onViewDetails: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: string) => void;
}

const STATUS_FLOW: Record<string, string[]> = {
  todo: ['in_progress'],
  in_progress: ['todo', 'done'],
  done: ['in_progress'],
};

const STATUS_LABELS: Record<string, string> = {
  todo: 'A Fazer',
  in_progress: 'Em Progresso',
  done: 'Concluída',
};

function formatDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function getPriorityIcon(level: number) {
  switch (level) {
    case 4:
      return <Fire size={12} weight="fill" />;
    case 3:
      return <Lightning size={12} weight="fill" />;
    case 2:
      return <Warning size={12} weight="fill" />;
    default:
      return <Leaf size={12} weight="fill" />;
  }
}

function getPriorityClass(level: number): string {
  switch (level) {
    case 4:
      return 'priority-critical';
    case 3:
      return 'priority-high';
    case 2:
      return 'priority-medium';
    default:
      return 'priority-low';
  }
}

export default function TaskCard({
  task,
  onViewDetails,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskCardProps) {
  const [isDragging, setIsDragging] = useState(false);

  const isOverdue =
    task.due_date && task.status !== 'done' && new Date(task.due_date + 'T00:00:00') < new Date();

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', String(task.id));
    e.dataTransfer.effectAllowed = 'move';
    setIsDragging(true);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-roledescription="draggable item"
      aria-label={`Tarefa: ${task.title}, Prioridade: ${task.priority_name}`}
      className={`bg-surface-700/80 rounded-xl border border-surface-600/50 p-4 card-hover cursor-grab group relative overflow-hidden ${
        isDragging ? 'opacity-50 rotate-1 scale-95' : ''
      }`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => onViewDetails(task)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onViewDetails(task);
        }
      }}
    >
      {/* Priority accent line */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] opacity-80"
        style={{
          background: `linear-gradient(90deg, ${task.priority_color}, transparent)`,
        }}
      />

      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 flex-1 pr-2">
          <DotsSixVertical
            size={14}
            className="text-surface-400 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            weight="bold"
            aria-hidden="true"
          />
          <h3 className="font-semibold text-white text-sm leading-tight">{task.title}</h3>
        </div>
        <div
          className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 text-white ${getPriorityClass(task.priority_level)}`}
          title={task.priority_name}
          aria-hidden="true"
        >
          {getPriorityIcon(task.priority_level)}
        </div>
      </div>

      {task.description && (
        <p className="text-xs text-surface-300 mb-3 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5 mb-3" aria-label="Tags da tarefa" role="group">
        <span
          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium bg-surface-600/80 border border-surface-500/50"
          style={{ color: task.category_color }}
        >
          <Tag size={10} weight="bold" aria-hidden="true" />
          {task.category_name}
        </span>
        <span
          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-medium bg-surface-600/80 border border-surface-500/50"
          style={{ color: task.priority_color }}
        >
          <Flag size={10} weight="fill" aria-hidden="true" />
          {task.priority_name}
        </span>
      </div>

      {task.due_date && (
        <div
          className={`flex items-center gap-1.5 text-xs mb-3 ${
            isOverdue ? 'text-red-400' : 'text-surface-300'
          }`}
          aria-label={`Prazo: ${formatDate(task.due_date)}${isOverdue ? ', atrasada' : ''}`}
        >
          <CalendarBlank size={13} aria-hidden="true" />
          <span>{formatDate(task.due_date)}</span>
          {isOverdue && (
            <span
              className="font-semibold text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded text-[10px]"
              aria-hidden="true"
            >
              atrasada
            </span>
          )}
        </div>
      )}

      <div
        className="flex items-center justify-between pt-3 border-t border-surface-600/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-0.5" role="group" aria-label="Ações de status">
          {STATUS_FLOW[task.status]?.map((nextStatus) => (
            <button
              key={nextStatus}
              onClick={() => onStatusChange(task, nextStatus)}
              className="p-1.5 rounded-lg hover:bg-surface-600 text-surface-400 hover:text-accent-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-700 focus-visible:ring-accent-primary transition-all duration-200"
              title={`Mover para ${STATUS_LABELS[nextStatus]}`}
              aria-label={`Mover tarefa ${task.title} para ${STATUS_LABELS[nextStatus]}`}
            >
              {nextStatus === 'todo' ? <ArrowLeft size={15} /> : <ArrowRight size={15} />}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200">
          <button
            onClick={() => onEdit(task)}
            className="p-1.5 rounded-lg hover:bg-accent-secondary/10 text-surface-400 hover:text-accent-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-secondary/50 transition-all duration-200"
            title="Editar"
            aria-label={`Editar tarefa ${task.title}`}
          >
            <PencilSimple size={15} />
          </button>
          <button
            onClick={() => onDelete(task)}
            className="p-1.5 rounded-lg hover:bg-red-500/10 text-surface-400 hover:text-red-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50 transition-all duration-200"
            title="Excluir"
            aria-label={`Excluir tarefa ${task.title}`}
          >
            <Trash size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
