"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, AnalyticsSummary, Inspection, TrendPoint, ViolationStat } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { formatDate, formatDuration } from "@/lib/utils";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

function StatTile({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
}) {
  return (
    <Card className="flex flex-col gap-1.5">
      <p className="text-caption">{label}</p>
      <p
        className="text-[2rem] font-bold tracking-tight leading-none"
        style={{ color: accent || "var(--color-text)" }}
      >
        {value}
      </p>
      {sub && <p className="text-footnote">{sub}</p>}
    </Card>
  );
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [violations, setViolations] = useState<ViolationStat[]>([]);
  const [recent, setRecent] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = () => {
    setError(false);
    setLoading(true);
    Promise.all([
      api.analytics.summary(),
      api.analytics.trends(),
      api.analytics.violations(),
      api.inspections.list({ pageSize: "10", page: "1" }),
    ])
      .then(([s, t, v, insp]) => {
        setSummary(s);
        setTrends(t);
        setViolations(v);
        setRecent(insp.data);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  if (loading)
    return (
      <div className="space-y-6">
        <Skeleton className="h-7 w-40" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <div className="grid grid-cols-5 gap-4">
          <Skeleton className="h-64 col-span-3" />
          <Skeleton className="h-64 col-span-2" />
        </div>
      </div>
    );

  if (error)
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-footnote">Failed to load dashboard data.</p>
        <Button variant="secondary" onClick={load}>Retry</Button>
      </div>
    );

  return (
    <div className="space-y-7 animate-fade-in">
      <div>
        <h1 className="text-title text-[var(--color-text)]">Dashboard</h1>
        <p className="text-footnote mt-1">Compliance overview across all inspections</p>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile
          label="Total Inspections"
          value={summary?.total ?? 0}
          sub="All time"
        />
        <StatTile
          label="Compliance Rate"
          value={`${summary?.complianceRate ?? 0}%`}
          sub={`${summary?.compliant ?? 0} compliant`}
          accent="var(--color-success)"
        />
        <StatTile
          label="Pending Review"
          value={summary?.pendingCount ?? 0}
          sub="Requires attention"
          accent={(summary?.pendingCount ?? 0) > 0 ? "var(--color-warning)" : undefined}
        />
        <StatTile
          label="Avg Processing"
          value={summary?.avgProcessingMs ? formatDuration(summary.avgProcessingMs) : "—"}
          sub="Per inspection"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-5 gap-4">
        <Card className="col-span-3">
          <h3 className="text-headline mb-5">Inspections Over Time</h3>
          {trends.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={trends}>
                <defs>
                  <linearGradient id="gCompliant" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-success)" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="var(--color-success)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--color-text-tertiary)" }} tickFormatter={d => d.slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-text-tertiary)" }} />
                <Tooltip
                  contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 10, fontSize: 12 }}
                />
                <Area type="monotone" dataKey="compliant" stroke="var(--color-success)" fill="url(#gCompliant)" strokeWidth={2} name="Compliant" />
                <Area type="monotone" dataKey="nonCompliant" stroke="var(--color-danger)" fill="none" strokeDasharray="4 2" strokeWidth={1.5} name="Non-compliant" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-footnote">No trend data yet</div>
          )}
        </Card>

        <Card className="col-span-2">
          <h3 className="text-headline mb-5">Top Violations</h3>
          {violations.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={violations.slice(0, 6)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "var(--color-text-tertiary)" }} />
                <YAxis type="category" dataKey="ruleId" tick={{ fontSize: 10, fill: "var(--color-text-tertiary)" }} width={40} />
                <Tooltip
                  contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 10, fontSize: 12 }}
                />
                <Bar dataKey="count" fill="var(--color-brand)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-footnote">No violations recorded</div>
          )}
        </Card>
      </div>

      {/* Recent inspections */}
      <Card padding="none">
        <div
          className="px-5 py-3.5 flex items-center justify-between"
          style={{ borderBottom: "1px solid var(--color-separator)" }}
        >
          <h3 className="text-headline">Recent Inspections</h3>
          <Link
            href="/inspections"
            className="text-[13px] font-medium text-[var(--color-brand)] hover:text-[var(--color-brand-hover)] transition-colors"
          >
            View all →
          </Link>
        </div>
        <div>
          {recent.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-footnote mb-4">No inspections yet</p>
              <Link href="/upload">
                <Button variant="secondary" size="sm">Upload first package →</Button>
              </Link>
            </div>
          ) : (
            recent.map((insp, i) => (
              <Link
                key={insp.id}
                href={`/inspections/${insp.id}`}
                className="flex items-center gap-4 px-5 py-3 hover:bg-[var(--color-fill)] transition-colors"
                style={i > 0 ? { borderTop: "1px solid var(--color-separator)" } : {}}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-[var(--color-text)] truncate">
                    {insp.productName || "Unnamed product"}
                  </p>
                  <p className="text-footnote">{formatDate(insp.createdAt)}</p>
                </div>
                <StatusBadge status={insp.status} />
              </Link>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
