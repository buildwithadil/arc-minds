"use client";
import { useEffect, useState } from "react";
import { api, TrendPoint, ViolationStat } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

type Period = "7d" | "30d" | "90d";

const PERIOD_LABELS: Record<Period, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
};

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>("30d");
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [violations, setViolations] = useState<ViolationStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.analytics.trends(period),
      api.analytics.violations(period),
    ]).then(([t, v]) => {
      setTrends(t);
      setViolations(v);
    }).finally(() => setLoading(false));
  }, [period]);

  const totalInPeriod = trends.reduce((s, t) => s + (t.total || 0), 0);
  const totalCompliant = trends.reduce((s, t) => s + (t.compliant || 0), 0);
  const complianceRate = totalInPeriod ? Math.round((totalCompliant / totalInPeriod) * 100) : 0;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Analytics</h1>
          <p className="text-slate-500 text-sm mt-1">Compliance trends and violation breakdown</p>
        </div>
        <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
          {(["7d", "30d", "90d"] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={[
                "text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-100",
                period === p
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700",
              ].join(" ")}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-4">
        {loading ? (
          [...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)
        ) : (
          <>
            <Card>
              <p className="text-sm text-slate-500 font-medium">Inspections ({PERIOD_LABELS[period]})</p>
              <p className="text-3xl font-bold tracking-tight mt-1">{totalInPeriod.toLocaleString()}</p>
            </Card>
            <Card>
              <p className="text-sm text-slate-500 font-medium">Compliance Rate</p>
              <p className="text-3xl font-bold tracking-tight mt-1" style={{ color: "var(--color-success)" }}>
                {complianceRate}%
              </p>
            </Card>
            <Card>
              <p className="text-sm text-slate-500 font-medium">Distinct Violations</p>
              <p className="text-3xl font-bold tracking-tight mt-1">{violations.length}</p>
            </Card>
          </>
        )}
      </div>

      {/* Compliance area chart */}
      <Card>
        <h3 className="text-sm font-semibold text-slate-700 mb-6">Compliance Rate Over Time</h3>
        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : trends.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-slate-400 text-sm">No data for this period</div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={trends}>
              <defs>
                <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16A34A" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gN" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#DC2626" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="compliant" stroke="#16A34A" fill="url(#gC)" strokeWidth={2} name="Compliant" />
              <Area type="monotone" dataKey="nonCompliant" stroke="#DC2626" fill="url(#gN)" strokeWidth={2} name="Non-Compliant" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Card>

      {/* Daily volume + violations side by side */}
      <div className="grid grid-cols-5 gap-4">
        <Card className="col-span-2">
          <h3 className="text-sm font-semibold text-slate-700 mb-6">Daily Volume</h3>
          {loading ? (
            <Skeleton className="h-56 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={d => d.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="total" fill="#1D4ED8" radius={[4, 4, 0, 0]} name="Total" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="col-span-3">
          <h3 className="text-sm font-semibold text-slate-700 mb-6">Violation Frequency by Rule</h3>
          {loading ? (
            <Skeleton className="h-56 w-full" />
          ) : violations.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-slate-400 text-sm">No violations in this period</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={violations.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="ruleName" tick={{ fontSize: 10 }} width={90} />
                <Tooltip />
                <Bar dataKey="count" fill="#DC2626" radius={[0, 4, 4, 0]} name="Violations" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </div>
  );
}
