'use client';

import { useEffect, useState, createContext, useContext, useCallback, ReactNode } from 'react';
import { CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface AdminToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const AdminToastContext = createContext<AdminToastContextValue>({
  showToast: () => {},
});

export function useAdminToast() {
  return useContext(AdminToastContext);
}

const ICONS: Record<ToastType, React.ElementType> = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const STYLES: Record<ToastType, string> = {
  success: 'admin-toast-success',
  error: 'admin-toast-error',
  warning: 'admin-toast-success', // reuse accent border
  info: 'admin-toast-success',
};

let nextId = 0;

export function AdminToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = ++nextId;
    setToast({ id, message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <AdminToastContext.Provider value={{ showToast }}>
      {children}
      {toast && <AdminToastMessage toast={toast} onDismiss={() => setToast(null)} />}
    </AdminToastContext.Provider>
  );
}

function AdminToastMessage({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const Icon = ICONS[toast.type];
  const colors: Record<ToastType, string> = {
    success: 'var(--color-accent)',
    error: 'var(--color-alert)',
    warning: '#EF9F27',
    info: 'var(--color-tan)',
  };
  return (
    <div
      className={`admin-toast ${STYLES[toast.type]}`}
      role="alert"
      aria-live="polite"
      onClick={onDismiss}
      style={{ cursor: 'pointer' }}
    >
      <Icon size={16} style={{ color: colors[toast.type], flexShrink: 0 }} />
      {toast.message}
    </div>
  );
}
