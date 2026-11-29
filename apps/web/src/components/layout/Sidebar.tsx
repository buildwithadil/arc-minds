"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  Squares2X2Icon,
  PlusCircleIcon,
  ClipboardDocumentListIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  UserCircleIcon,
  ArrowRightStartOnRectangleIcon,
} from "@heroicons/react/20/solid";

const NAV = [
  { href: "/dashboard",   label: "Dashboard",      Icon: Squares2X2Icon },
  { href: "/upload",      label: "New Inspection",  Icon: PlusCircleIcon },
  { href: "/inspections", label: "Inspections",     Icon: ClipboardDocumentListIcon },
];

const SUPERVISOR_NAV = [
  { href: "/analytics", label: "Analytics", Icon: ChartBarIcon },
];

const ADMIN_NAV = [
  { href: "/admin", label: "Admin", Icon: Cog6ToothIcon },
];

const ROLE_COLOR: Record<string, string> = {
  admin:      "text-[var(--color-info)] bg-[var(--color-info-bg)]",
  supervisor: "text-[var(--color-warning)] bg-[var(--color-warning-bg)]",
  officer:    "text-[var(--color-text-tertiary)] bg-[var(--color-fill-hover)]",
};

export function Sidebar() {
  const pathname = usePathname();
  const { officer, logout } = useAuth();

  const isSupervisorOrAdmin = officer?.role === "supervisor" || officer?.role === "admin";

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : pathname?.startsWith(href);

  const linkClass = (href: string) => cn(
    "flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-sm)] text-sm transition-all duration-[var(--dur-fast)]",
    isActive(href)
      ? "bg-[var(--color-brand-tint)] text-[var(--color-brand)] font-medium"
      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-fill)] hover:text-[var(--color-text)]"
  );

  return (
    <aside
      className="glass-sidebar w-60 h-screen fixed left-0 top-0 z-30 flex flex-col"
      style={{
        background: "var(--color-surface-glass)",
        backdropFilter: "blur(20px) saturate(180%)",
        WebkitBackdropFilter: "blur(20px) saturate(180%)",
        borderRight: "1px solid var(--color-separator)",
      }}
    >
      {/* Wordmark */}
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-[6px] flex items-center justify-center flex-shrink-0"
            style={{ background: "var(--color-brand)" }}
          >
            <span className="text-white text-[10px] font-bold tracking-tight leading-none">AM</span>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[var(--color-text)] tracking-tight leading-none">
              ARC MINDS
            </p>
            <p className="text-[11px] text-[var(--color-text-tertiary)] mt-0.5 leading-none">
              Legal Metrology
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 pb-4 overflow-y-auto space-y-4">
        <div className="space-y-0.5">
          {NAV.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className={linkClass(href)}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </Link>
          ))}
        </div>

        {isSupervisorOrAdmin && (
          <div>
            <p className="text-caption px-2.5 mb-1.5">Insights</p>
            <div className="space-y-0.5">
              {SUPERVISOR_NAV.map(({ href, label, Icon }) => (
                <Link key={href} href={href} className={linkClass(href)}>
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {officer?.role === "admin" && (
          <div>
            <p className="text-caption px-2.5 mb-1.5">Management</p>
            <div className="space-y-0.5">
              {ADMIN_NAV.map(({ href, label, Icon }) => (
                <Link key={href} href={href} className={linkClass(href)}>
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* User + sign out */}
      <div className="px-3 pb-5 space-y-1">
        <Link
          href="/profile"
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-sm)] hover:bg-[var(--color-fill)] transition-colors duration-[var(--dur-fast)] group"
        >
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[var(--color-brand)]"
            style={{ background: "var(--color-brand-tint)" }}
          >
            <span className="text-xs font-semibold">
              {officer?.name?.charAt(0)?.toUpperCase() || "O"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-medium text-[var(--color-text)] truncate">{officer?.name}</p>
            <span
              className={cn(
                "inline-block text-[10px] font-medium px-1.5 py-0.5 rounded-[3px] capitalize leading-tight",
                ROLE_COLOR[officer?.role || "officer"]
              )}
            >
              {officer?.role}
            </span>
          </div>
          <UserCircleIcon className="w-4 h-4 text-[var(--color-text-tertiary)] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
        </Link>

        <button
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 text-sm text-[var(--color-text-secondary)] rounded-[var(--radius-sm)] hover:bg-[var(--color-danger-bg)] hover:text-[var(--color-danger)] transition-all duration-[var(--dur-fast)]"
        >
          <ArrowRightStartOnRectangleIcon className="w-4 h-4 flex-shrink-0" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
