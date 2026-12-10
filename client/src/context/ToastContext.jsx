import { createContext, useContext, useCallback, useState } from 'react';
import { CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const TYPE_STYLES = {
  success: 'border-emerald-500/50 bg-emerald-900/90 text-emerald-100',
  error: 'border-rose-500/50 bg-rose-900/90 text-rose-100',
  warning: 'border-amber-500/50 bg-amber-900/90 text-amber-100',
  info: 'border-indigo-500/50 bg-indigo-900/90 text-indigo-100',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(
    ({ message, type = 'info', duration = 4000, action = null }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type, duration, action }]);

      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }

      return id;
    },
    []
  );

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return ctx;
}

function ToastItem({ toast, onRemove }) {
  const { id, message, type, action } = toast;
  const Icon = ICONS[type] || Info;
  const style = TYPE_STYLES[type] || TYPE_STYLES.info;

  return (
    <div
      className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xl animate-in slide-in-from-bottom-4 fade-in duration-200 ${style}`}
      role="alert"
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{message}</span>
      {action && (
        <button
          type="button"
          onClick={() => {
            action.onClick?.();
            onRemove(id);
          }}
          className="ml-1 rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold text-white hover:bg-white/25 transition"
        >
          {action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => onRemove(id)}
        className="ml-2 opacity-60 hover:opacity-100 transition"
        aria-label="Dismiss"
      >
        <span className="h-3.5 w-3.5 flex items-center justify-center">×</span>
      </button>
    </div>
  );
}