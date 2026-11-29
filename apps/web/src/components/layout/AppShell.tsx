"use client";
import { useAuth } from "@/lib/auth";
import { Sidebar } from "./Sidebar";
import { Spinner } from "@/components/ui/Spinner";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { loading, officer } = useAuth();

  if (loading || !officer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--color-bg)]">
      <Sidebar />
      <main className="flex-1 ml-60 px-8 py-8 min-h-screen animate-fade-in">
        {children}
      </main>
    </div>
  );
}
