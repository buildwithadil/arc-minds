"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "◼" },
  { href: "/upload", label: "New Inspection", icon: "⊕" },
  { href: "/inspections", label: "Inspections", icon: "≡" },
  { href: "/analytics", label: "Analytics", icon: "▲" },
];
const ADMIN_NAV = [{ href: "/admin", label: "Admin", icon: "⚙" }];

export function Sidebar() {
  const pathname = usePathname();
  const { officer, logout } = useAuth();

  return (
    <aside className="w-64 h-screen bg-[var(--color-surface)] border-r border-[var(--color-border)] flex flex-col fixed left-0 top-0 z-30">
      <div className="px-6 py-5 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[var(--color-brand)] rounded-[8px] flex items-center justify-center">
            <span className="text-white text-xs font-bold tracking-tight">AM</span>
          </div>
          <div>
            <p className="text-sm font-bold text-[var(--color-text)] tracking-tight">ARC MINDS</p>
            <p className="text-xs text-[var(--color-text-muted)]">Legal Metrology</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <div className="space-y-0.5">
          {NAV.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm transition-all duration-150",
                pathname?.startsWith(item.href)
                  ? "bg-[var(--color-brand-light)] text-[var(--color-brand)] font-medium"
                  : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)]"
              )}
            >
              <span className="text-base">{item.icon}</span>
              {item.label}
            </Link>
          ))}
          {officer?.role === "admin" &&
            ADMIN_NAV.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm transition-all duration-150",
                  pathname?.startsWith(item.href)
                    ? "bg-[var(--color-brand-light)] text-[var(--color-brand)] font-medium"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)]"
                )}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            ))}
        </div>
      </nav>

      <div className="px-4 py-4 border-t border-[var(--color-border)]">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-[var(--color-brand-light)] flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-semibold text-[var(--color-brand)]">
              {officer?.name?.charAt(0).toUpperCase() || "O"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[var(--color-text)] truncate">{officer?.name}</p>
            <p className="text-xs text-[var(--color-text-muted)] capitalize">{officer?.role}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full text-left px-3 py-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] rounded-[8px] transition-all duration-150"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
