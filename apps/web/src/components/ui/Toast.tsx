"use client";
import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ToastType = "success" | "error" | "info";
interface ToastItem { id: string; type: ToastType; message: string; }
interface ToastContextType { toast: (message: string, type?: ToastType) => void; }

const ToastContext = createContext<ToastContextType>({ toast: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, type: ToastType = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, type, message }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);

  const icons: Record<ToastType, string> = { success: "✓", error: "✕", info: "ℹ" };
  const styles: Record<ToastType, string> = {
    success: "border-l-4 border-[var(--color-success)]",
    error: "border-l-4 border-[var(--color-danger)]",
    info: "border-l-4 border-[var(--color-brand)]",
  };
  const iconColors: Record<ToastType, string> = {
    success: "text-[var(--color-success)]",
    error: "text-[var(--color-danger)]",
    info: "text-[var(--color-brand)]",
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div
            key={t.id}
            className={cn(
              "animate-slide-in bg-white shadow-lg rounded-[10px] px-4 py-3 flex items-center gap-3 min-w-[280px] pointer-events-auto",
              styles[t.type]
            )}
          >
            <span className={cn("font-bold text-sm", iconColors[t.type])}>{icons[t.type]}</span>
            <p className="text-sm text-[var(--color-text)]">{t.message}</p>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
