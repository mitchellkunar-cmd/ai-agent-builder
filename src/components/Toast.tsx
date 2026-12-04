"use client";

import { useState, useCallback, createContext, useContext } from "react";

interface Toast { id: string; message: string; }
interface ToastContextType { toast: (message: string) => void; }
const ToastContext = createContext<ToastContextType>({ toast: () => {} });
export function useToast() { return useContext(ToastContext); }

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2500);
  }, []);

  return (
    <ToastContext.Provider value={{ toast: addToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map((t) => (
          <div key={t.id} className="px-3 py-2 bg-surface-800 border border-border rounded-[var(--radius-md)] text-[12px] text-text-secondary shadow-sm">
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
