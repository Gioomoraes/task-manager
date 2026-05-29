import { useState } from 'react';
import type { Task, Category, Priority, TaskFormData } from '../types';
import { createTask, updateTask } from '../api';
import { X, FloppyDisk, Plus } from '@phosphor-icons/react';

interface TaskFormModalProps {
  task: Task | null;
  categories: Category[];
  priorities: Priority[];
  onClose: () => void;
  onSaved: () => void;
}

export default function TaskFormModal({
  task,
  categories,
  priorities,
  onClose,
  onSaved,
}: TaskFormModalProps) {
  const isEditing = !!task;

  const [form, setForm] = useState<TaskFormData>({
    title: task?.title || '',
    description: task?.description || '',
    priority_id: task?.priority_id || priorities[1]?.id || 1,
    category_id: task?.category_id || categories[0]?.id || 1,
    due_date: task?.due_date || '',
    status: task?.status || 'todo',
  });

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    setLoading(true);
    try {
      if (isEditing && task) {
        await updateTask(task.id, form);
      } else {
        await createTask(form);
      }
      onSaved();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in"
        onClick={onClose}
      />
      <div className="relative bg-surface-800 border border-surface-600/50 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-surface-600/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent-primary/10 flex items-center justify-center">
              {isEditing ? (
                <FloppyDisk size={16} className="text-accent-primary" />
              ) : (
                <Plus size={16} className="text-accent-primary" />
              )}
            </div>
            <h2 className="text-lg font-bold text-white">
              {isEditing ? 'Editar Tarefa' : 'Nova Tarefa'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-600 text-surface-300 hover:text-white transition-all duration-200"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-surface-200 mb-2">Título *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-dark w-full px-4 py-2.5 rounded-xl text-sm"
              placeholder="Digite o título da tarefa"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-200 mb-2">Descrição</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-dark w-full px-4 py-2.5 rounded-xl text-sm resize-none"
              rows={3}
              placeholder="Descreva a tarefa..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-200 mb-2">Prioridade</label>
              <select
                value={form.priority_id}
                onChange={(e) => setForm({ ...form, priority_id: Number(e.target.value) })}
                className="input-dark w-full px-4 py-2.5 rounded-xl text-sm"
              >
                {priorities.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-200 mb-2">Categoria</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}
                className="input-dark w-full px-4 py-2.5 rounded-xl text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-200 mb-2">
              Data de Vencimento
            </label>
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              className="input-dark w-full px-4 py-2.5 rounded-xl text-sm"
            />
          </div>

          {isEditing && (
            <div>
              <label className="block text-sm font-medium text-surface-200 mb-2">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-dark w-full px-4 py-2.5 rounded-xl text-sm"
              >
                <option value="todo">A Fazer</option>
                <option value="in_progress">Em Progresso</option>
                <option value="done">Concluída</option>
              </select>
            </div>
          )}

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-surface-500 rounded-xl text-surface-200 font-medium hover:bg-surface-700 transition-all duration-200 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !form.title.trim()}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-accent-primary to-emerald-500 hover:from-accent-primary hover:to-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-surface-900 rounded-xl font-semibold transition-all duration-200 text-sm shadow-lg shadow-accent-primary/20"
            >
              {loading ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Criar Tarefa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
