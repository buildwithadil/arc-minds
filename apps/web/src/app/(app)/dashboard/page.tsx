"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, AnalyticsSummary, Inspection, TrendPoint, ViolationStat } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDate, formatDuration } from "@/lib/utils";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

function StatCard({
  title, value, sub, color,
}: {
  title: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <Card className="flex flex-col gap-1">
      <p className="text-sm text-slate-500 font-medium">{title}</p>
      <p className="text-3xl font-bold tracking-tight" style={{ color: color || "var(--color-text)" }}>
        {value}
      </p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </Card>
  );
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [violations, setViolations] = useState<ViolationStat[]>([]);
  const [recent, setRecent] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.analytics.summary(),
      api.analytics.trends(),
      api.analytics.violations(),
      api.inspections.list({ pageSize: "10" }),
    ])
      .then(([s, t, v, insp]) => {
        setSummary(s);
        setTrends(t);
        setViolations(v);
        setRecent(insp.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <div className="grid grid-cols-5 gap-4">
          <Skeleton className="h-72 col-span-3" />
          <Skeleton className="h-72 col-span-2" />
        </div>
      </div>
    );

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Compliance overview across all inspections</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Inspections" value={summary?.total || 0} sub="All time" />
        <StatCard
          title="Compliance Rate"
          value={`${summary?.complianceRate || 0}%`}
          color="var(--color-success)"
          sub={`${summary?.compliant || 0} compliant`}
        />
        <StatCard
          title="Pending Review"
          value={summary?.pendingCount || 0}
          color={summary?.pendingCount ? "var(--color-warning)" : undefined}
          sub="Requires attention"
        />
        <StatCard
          title="Avg Processing"
          value={summary?.avgProcessingMs ? formatDuration(summary.avgProcessingMs) : "—"}
          sub="Per inspection"
        />
      </div>

      <div className="grid grid-cols-5 gap-4">
        <Card className="col-span-3">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Inspections Over Time</h3>
          {trends.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trends}>
                <defs>
                  <linearGradient id="gCompliant" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="compliant" stroke="#16A34A" fill="url(#gCompliant)" strokeWidth={2} name="Compliant" />
                <Area type="monotone" dataKey="nonCompliant" stroke="#DC2626" fill="none" strokeDasharray="4 2" strokeWidth={1.5} name="Non-compliant" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-56 flex items-center justify-center text-slate-400 text-sm">No trend data yet</div>
          )}
        </Card>
        <Card className="col-span-2">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Top Violations</h3>
          {violations.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={violations.slice(0, 6)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="ruleId" tick={{ fontSize: 10 }} width={40} />
                <Tooltip />
                <Bar dataKey="count" fill="#1D4ED8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-56 flex items-center justify-center text-slate-400 text-sm">No violations recorded</div>
          )}
        </Card>
      </div>

      <Card padding="none">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-700">Recent Inspections</h3>
          <Link href="/inspections" className="text-xs text-blue-600 hover:text-blue-700 font-medium">View all →</Link>
        </div>
        <div className="divide-y divide-slate-50">
          {recent.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-slate-400 text-sm mb-3">No inspections yet</p>
              <Link href="/upload" className="text-sm text-blue-600 font-medium hover:underline">Upload your first package →</Link>
            </div>
          ) : (
            recent.map(insp => (
              <Link
                key={insp.id}
                href={`/inspections/${insp.id}`}
                className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{insp.productName || "Unnamed product"}</p>
                  <p className="text-xs text-slate-400">{formatDate(insp.createdAt)}</p>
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
