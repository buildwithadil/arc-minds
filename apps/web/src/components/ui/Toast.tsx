"use client";
import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ToastType = "success" | "error" | "info";
interface ToastItem { id: string; type: ToastType; message: string; }
interface ToastContextType { toast: (message: string, type?: ToastType) => void; }

const ToastContext = createContext<ToastContextType>({ toast: () => {} });

const ICONS: Record<ToastType, string> = {
  success: "✓",
  error: "✕",
  info: "·",
};

const DOT_COLORS: Record<ToastType, string> = {
  success: "bg-[var(--color-success)]",
  error:   "bg-[var(--color-danger)]",
  info:    "bg-[var(--color-info)]",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, type: ToastType = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, type, message }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Apple-style: centered bottom, pill shape, dark glass */}
      <div className="fixed bottom-8 left-0 right-0 z-50 flex flex-col items-center gap-2 pointer-events-none px-4">
        {toasts.map(t => (
          <div
            key={t.id}
            className={cn(
              "animate-toast pointer-events-auto",
              "flex items-center gap-2.5 px-5 py-3",
              "rounded-[var(--radius-pill)] shadow-[var(--shadow-lg)]",
              "text-sm font-medium text-white",
              "backdrop-blur-xl",
            )}
            style={{ background: "rgba(28,28,30,0.84)" }}
          >
            <span className={cn("w-2 h-2 rounded-full flex-shrink-0", DOT_COLORS[t.type])} />
            {ICONS[t.type]} {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
