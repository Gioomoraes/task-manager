import { House, Kanban, ChartBar, Gear, SignOut, Lightning } from '@phosphor-icons/react';

interface SidebarProps {
  totalTasks: number;
  doneTasks: number;
  pendingTasks: number;
}

export default function Sidebar({ totalTasks, doneTasks, pendingTasks }: SidebarProps) {
  const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const navItems = [
    { icon: House, label: 'Início', active: false },
    { icon: Kanban, label: 'Quadro', active: true },
    { icon: ChartBar, label: 'Relatórios', active: false },
    { icon: Gear, label: 'Configurações', active: false },
  ];

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[72px] lg:w-[240px] bg-surface-800 border-r border-surface-600/50 flex flex-col z-40 animate-fade-in">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-6 lg:px-5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-primary to-accent-secondary flex items-center justify-center flex-shrink-0 animate-pulse-glow">
          <Lightning size={22} weight="fill" className="text-white" />
        </div>
        <div className="hidden lg:block">
          <h1 className="text-base font-bold text-white tracking-tight">TaskFlow</h1>
          <p className="text-[11px] text-surface-300 font-medium">Gerenciador de Tarefas</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navegação principal">
        {navItems.map((item) => (
          <button
            key={item.label}
            aria-label={item.label}
            aria-current={item.active ? 'page' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
              item.active
                ? 'bg-accent-primary/10 text-accent-primary'
                : 'text-surface-200 hover:text-white hover:bg-surface-600/50'
            }`}
          >
            <item.icon
              size={20}
              weight={item.active ? 'fill' : 'regular'}
              className="flex-shrink-0"
            />
            <span className="hidden lg:block text-sm font-medium">{item.label}</span>
            {item.active && (
              <div className="hidden lg:block ml-auto w-1.5 h-1.5 rounded-full bg-accent-primary" />
            )}
          </button>
        ))}
      </nav>

      {/* Progress Card */}
      <div className="px-3 pb-4">
        <div className="hidden lg:block glass-light rounded-xl p-4 mb-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-surface-200">Progresso</span>
            <span className="text-xs font-bold text-accent-primary">{completionRate}%</span>
          </div>
          <div className="w-full h-1.5 bg-surface-600 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-accent-primary to-accent-secondary rounded-full transition-all duration-700 ease-out"
              style={{ width: `${completionRate}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-3 text-[11px] text-surface-300">
            <span>{doneTasks} concluídas</span>
            <span>{pendingTasks} pendentes</span>
          </div>
        </div>

        {/* User area */}
        <button
          aria-label="Sair"
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-surface-200 hover:text-white hover:bg-surface-600/50 transition-all duration-200"
        >
          <SignOut size={20} className="flex-shrink-0" />
          <span className="hidden lg:block text-sm font-medium">Sair</span>
        </button>
      </div>
    </aside>
  );
}
