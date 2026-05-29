import { X } from '@phosphor-icons/react';

interface NotificationProps {
  message: string;
  type: 'error' | 'success';
  onDismiss: () => void;
  autoDismissMs?: number; // default 5000
}

export default function Notification({ message, type, onDismiss }: NotificationProps) {
  const isError = type === 'error';

  const accentClasses = isError
    ? 'bg-red-500/10 border-red-500 text-red-400'
    : 'bg-green-500/10 border-green-500 text-green-400';

  const iconBgClasses = isError ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400';

  return (
    <div
      role="alert"
      className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 border rounded-xl shadow-lg animate-fade-in ${accentClasses}`}
    >
      <span className={`w-2 h-2 rounded-full ${isError ? 'bg-red-500' : 'bg-green-500'}`} />
      <p className="text-sm font-medium flex-1">{message}</p>
      <button
        onClick={onDismiss}
        aria-label="Fechar notificação"
        className={`p-1 rounded-lg transition-colors duration-200 hover:${isError ? 'bg-red-500/20' : 'bg-green-500/20'} ${iconBgClasses}`}
      >
        <X size={16} weight="bold" />
      </button>
    </div>
  );
}
