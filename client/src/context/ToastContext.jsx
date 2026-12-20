import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import styles from './ToastContext.module.css';

const ToastContext = createContext({
  showToast: () => {},
});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, tone = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => {
        if (prev.some((t) => t.message === message)) return prev;
        return [...prev.slice(-3), { id, message, tone }];
      });
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className={styles.container} aria-live="polite" aria-atomic="true">
        {toasts.map((t) => (
          <div key={t.id} className={styles.toast} role="status">
            {t.tone === 'error' ? (
              <AlertCircle size={17} className={styles.errorIcon} aria-hidden="true" />
            ) : t.tone === 'info' ? (
              <Info size={17} className={styles.infoIcon} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={17} className={styles.successIcon} aria-hidden="true" />
            )}
            <span className={styles.message}>{t.message}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              className={styles.close}
              onClick={() => dismissToast(t.id)}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
