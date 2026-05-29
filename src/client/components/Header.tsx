import { CheckCircle, ClipboardText, Clock, Plus, MagnifyingGlass } from '@phosphor-icons/react';

interface HeaderProps {
  totalTasks: number;
  doneTasks: number;
  pendingTasks: number;
  onCreateNew: () => void;
}

export default function Header({ totalTasks, doneTasks, pendingTasks, onCreateNew }: HeaderProps) {
  return (
    <header className="glass border-b border-surface-600/50 sticky top-0 z-30 animate-fade-in">
      <div className="px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Quadro de Tarefas</h2>
            <p className="text-sm text-surface-300 mt-0.5">
              Gerencie e acompanhe o progresso dos seus projetos
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Stats pills */}
            <div className="hidden md:flex items-center gap-2">
              <div className="flex items-center gap-2 bg-surface-700/80 px-3 py-2 rounded-lg border border-surface-600/50">
                <ClipboardText size={16} className="text-surface-200" />
                <span className="text-xs font-semibold text-surface-100">{totalTasks}</span>
              </div>
              <div className="flex items-center gap-2 bg-amber-500/10 px-3 py-2 rounded-lg border border-amber-500/20">
                <Clock size={16} className="text-amber-400" />
                <span className="text-xs font-semibold text-amber-300">{pendingTasks}</span>
              </div>
              <div className="flex items-center gap-2 bg-accent-primary/10 px-3 py-2 rounded-lg border border-accent-primary/20">
                <CheckCircle size={16} className="text-accent-primary" />
                <span className="text-xs font-semibold text-accent-primary">{doneTasks}</span>
              </div>
            </div>

            {/* Create button */}
            <button
              onClick={onCreateNew}
              className="btn-glow flex items-center gap-2 bg-gradient-to-r from-accent-primary to-emerald-500 hover:from-accent-primary hover:to-emerald-400 text-surface-900 px-5 py-2.5 rounded-xl font-semibold transition-all duration-200 shadow-lg shadow-accent-primary/20 hover:shadow-accent-primary/30 hover:scale-[1.02] active:scale-[0.98] text-sm"
            >
              <Plus size={18} weight="bold" />
              <span>Nova Tarefa</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
