"use client";
import { useAuth } from "@/lib/auth";
import { Sidebar } from "./Sidebar";
import { Spinner } from "@/components/ui/Spinner";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
        <Spinner size="lg" className="text-[var(--color-brand)]" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--color-bg)]">
      <Sidebar />
      <main className="flex-1 ml-64 p-8 animate-fade-in min-h-screen">
        {children}
      </main>
    </div>
  );
}
