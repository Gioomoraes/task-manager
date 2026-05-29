import { useState, useEffect } from 'react';
import type { Task, Comment } from '../types';
import { fetchComments, createComment } from '../api';
import {
  X,
  CalendarBlank,
  Flag,
  Tag,
  CheckCircle,
  Trash,
  PencilSimple,
  ChatDots,
  PaperPlaneTilt,
  Fire,
  Lightning,
  Warning,
  Leaf,
} from '@phosphor-icons/react';

interface TaskDetailModalProps {
  task: Task;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: string) => void;
  onTaskUpdated: () => void;
}

export default function TaskDetailModal({
  task,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onTaskUpdated,
}: TaskDetailModalProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadComments();
  }, [task.id]);

  const loadComments = async () => {
    const data = await fetchComments(task.id);
    setComments(data);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setLoading(true);
    await createComment(task.id, newComment.trim());
    setNewComment('');
    await loadComments();
    setLoading(false);
  };

  const handleMarkDone = () => {
    onStatusChange(task, 'done');
    onTaskUpdated();
    onClose();
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Sem data';
    const date = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T00:00:00');
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  };

  const formatCommentDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const statusLabels: Record<string, string> = {
    todo: 'A Fazer',
    in_progress: 'Em Progresso',
    done: 'Concluída',
  };

  const statusColors: Record<string, string> = {
    todo: 'bg-surface-500/50 text-surface-200 border-surface-400/50',
    in_progress: 'bg-accent-secondary/10 text-accent-secondary border-accent-secondary/30',
    done: 'bg-accent-primary/10 text-accent-primary border-accent-primary/30',
  };

  function getPriorityIcon(level: number) {
    switch (level) {
      case 4:
        return <Fire size={16} weight="fill" className="text-red-400" />;
      case 3:
        return <Lightning size={16} weight="fill" className="text-orange-400" />;
      case 2:
        return <Warning size={16} weight="fill" className="text-amber-400" />;
      default:
        return <Leaf size={16} weight="fill" className="text-green-400" />;
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in"
        onClick={onClose}
      />
      <div className="relative bg-surface-800 border border-surface-600/50 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-surface-600/50">
          <div className="flex items-center gap-3">
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${statusColors[task.status]}`}
            >
              {statusLabels[task.status]}
            </span>
            <h2 className="text-lg font-bold text-white">{task.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-600 text-surface-300 hover:text-white transition-all duration-200"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Description */}
          {task.description && (
            <div className="bg-surface-700/50 rounded-xl p-4 border border-surface-600/30">
              <p className="text-sm text-surface-200 leading-relaxed">{task.description}</p>
            </div>
          )}

          {/* Meta info */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 bg-surface-700/30 rounded-xl p-3 border border-surface-600/30">
              {getPriorityIcon(task.priority_level)}
              <div>
                <p className="text-[11px] text-surface-400 uppercase tracking-wider">Prioridade</p>
                <p className="text-sm font-medium text-surface-100">{task.priority_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-surface-700/30 rounded-xl p-3 border border-surface-600/30">
              <Tag size={16} style={{ color: task.category_color }} weight="bold" />
              <div>
                <p className="text-[11px] text-surface-400 uppercase tracking-wider">Categoria</p>
                <p className="text-sm font-medium text-surface-100">{task.category_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-surface-700/30 rounded-xl p-3 border border-surface-600/30">
              <CalendarBlank size={16} className="text-surface-300" />
              <div>
                <p className="text-[11px] text-surface-400 uppercase tracking-wider">Vencimento</p>
                <p className="text-sm font-medium text-surface-100">{formatDate(task.due_date)}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-surface-600/50">
            {task.status !== 'done' && (
              <button
                onClick={handleMarkDone}
                className="flex items-center gap-2 px-4 py-2 bg-accent-primary/10 hover:bg-accent-primary/20 text-accent-primary rounded-xl text-sm font-medium transition-all duration-200 border border-accent-primary/20"
              >
                <CheckCircle size={16} weight="bold" />
                Marcar como Concluída
              </button>
            )}
            <button
              onClick={() => onEdit(task)}
              className="flex items-center gap-2 px-4 py-2 bg-accent-secondary/10 hover:bg-accent-secondary/20 text-accent-secondary rounded-xl text-sm font-medium transition-all duration-200 border border-accent-secondary/20"
            >
              <PencilSimple size={16} />
              Editar
            </button>
            <button
              onClick={() => onDelete(task)}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl text-sm font-medium transition-all duration-200 border border-red-500/20"
            >
              <Trash size={16} />
              Excluir
            </button>
          </div>

          {/* Comments */}
          <div className="pt-4 border-t border-surface-600/50">
            <div className="flex items-center gap-2 mb-4">
              <ChatDots size={18} className="text-surface-300" />
              <h3 className="font-semibold text-surface-100 text-sm">
                Comentários ({comments.length})
              </h3>
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2 mb-4">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Adicionar um comentário..."
                className="input-dark flex-1 px-4 py-2.5 rounded-xl text-sm"
              />
              <button
                type="submit"
                disabled={loading || !newComment.trim()}
                className="px-4 py-2.5 bg-accent-primary hover:bg-accent-primary/80 disabled:opacity-40 disabled:cursor-not-allowed text-surface-900 rounded-xl transition-all duration-200"
              >
                <PaperPlaneTilt size={16} weight="bold" />
              </button>
            </form>

            <div className="space-y-3 max-h-60 overflow-y-auto">
              {comments.length === 0 ? (
                <p className="text-sm text-surface-400 text-center py-6">Nenhum comentário ainda</p>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="bg-surface-700/50 rounded-xl p-3 border border-surface-600/30"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium text-surface-100">{comment.author}</span>
                      <span className="text-[11px] text-surface-400">
                        {formatCommentDate(comment.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-surface-300">{comment.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
