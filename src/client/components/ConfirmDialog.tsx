import { Warning } from '@phosphor-icons/react';

interface ConfirmDialogProps {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({ title, message, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in"
        onClick={onCancel}
      />
      <div className="relative bg-surface-800 border border-surface-600/50 rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-scale-in">
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center mb-4">
            <Warning size={28} weight="bold" className="text-red-400" />
          </div>
          <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
          <p className="text-sm text-surface-300 mb-6 leading-relaxed">{message}</p>
          <div className="flex gap-3 w-full">
            <button
              onClick={onCancel}
              className="flex-1 px-4 py-2.5 border border-surface-500 rounded-xl text-surface-200 font-medium hover:bg-surface-700 transition-all duration-200 text-sm"
            >
              Cancelar
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-all duration-200 text-sm shadow-lg shadow-red-500/20"
            >
              Excluir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
