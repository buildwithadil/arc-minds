"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, TrendPoint, ViolationStat } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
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
  const router = useRouter();
  const { officer, loading: authLoading } = useAuth();
  const [period, setPeriod] = useState<Period>("30d");
  const [trends, setTrends] = useState<TrendPoint[]>([]);
  const [violations, setViolations] = useState<ViolationStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!authLoading && officer?.role === "officer") router.replace("/dashboard");
  }, [officer, authLoading]);

  const load = (p: Period) => {
    if (authLoading || officer?.role === "officer") return;
    setLoading(true);
    setError(false);
    Promise.all([api.analytics.trends(p), api.analytics.violations(p)])
      .then(([t, v]) => { setTrends(t); setViolations(v); })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(period); }, [period, officer, authLoading]);

  const totalInPeriod = trends.reduce((s, t) => s + (t.total || 0), 0);
  const totalCompliant = trends.reduce((s, t) => s + (t.compliant || 0), 0);
  const complianceRate = totalInPeriod ? Math.round((totalCompliant / totalInPeriod) * 100) : 0;
  const violationsNamed = violations.map(v => ({ ...v, name: v.ruleName || v.ruleId }));

  const tooltipStyle = {
    contentStyle: {
      background: "var(--color-surface)",
      border: "1px solid var(--color-border)",
      borderRadius: 10,
      fontSize: 12,
    },
  };

  if (error)
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-footnote">Failed to load analytics data.</p>
        <Button variant="secondary" onClick={() => load(period)}>Retry</Button>
      </div>
    );

  return (
    <div className="space-y-7 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-title text-[var(--color-text)]">Analytics</h1>
          <p className="text-footnote mt-1">Compliance trends and violation breakdown</p>
        </div>
        {/* Period segmented control */}
        <div
          className="flex gap-0.5 p-0.5 rounded-[var(--radius-pill)]"
          style={{ background: "var(--color-fill-hover)" }}
        >
          {(["7d", "30d", "90d"] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className="text-xs font-medium px-4 py-1.5 rounded-[var(--radius-pill)] transition-all duration-[var(--dur-fast)]"
              style={
                period === p
                  ? { background: "var(--color-brand)", color: "#fff" }
                  : { color: "var(--color-text-secondary)" }
              }
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-3 gap-3">
        {loading ? (
          [...Array(3)].map((_, i) => <Skeleton key={i} className="h-24" />)
        ) : (
          <>
            <Card>
              <p className="text-caption">Inspections ({PERIOD_LABELS[period]})</p>
              <p className="text-[2rem] font-bold tracking-tight mt-1 text-[var(--color-text)]">
                {totalInPeriod.toLocaleString()}
              </p>
            </Card>
            <Card>
              <p className="text-caption">Compliance Rate</p>
              <p className="text-[2rem] font-bold tracking-tight mt-1" style={{ color: "var(--color-success)" }}>
                {complianceRate}%
              </p>
            </Card>
            <Card>
              <p className="text-caption">Distinct Violations</p>
              <p className="text-[2rem] font-bold tracking-tight mt-1 text-[var(--color-text)]">
                {violations.length}
              </p>
            </Card>
          </>
        )}
      </div>

      {/* Trend chart */}
      <Card>
        <h3 className="text-headline mb-5">Compliance Rate Over Time</h3>
        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : trends.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-footnote">No data for this period</div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={trends}>
              <defs>
                <linearGradient id="gC2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-success)" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="var(--color-success)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gN2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-danger)" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="var(--color-danger)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--color-text-tertiary)" }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-text-tertiary)" }} />
              <Tooltip {...tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="compliant" stroke="var(--color-success)" fill="url(#gC2)" strokeWidth={2} name="Compliant" />
              <Area type="monotone" dataKey="nonCompliant" stroke="var(--color-danger)" fill="url(#gN2)" strokeWidth={2} name="Non-Compliant" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Card>

      {/* Volume + violations */}
      <div className="grid grid-cols-5 gap-4">
        <Card className="col-span-2">
          <h3 className="text-headline mb-5">Daily Volume</h3>
          {loading ? (
            <Skeleton className="h-52 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--color-text-tertiary)" }} tickFormatter={d => d.slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-text-tertiary)" }} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="total" fill="var(--color-brand)" radius={[4, 4, 0, 0]} name="Total" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="col-span-3">
          <h3 className="text-headline mb-5">Violation Frequency by Rule</h3>
          {loading ? (
            <Skeleton className="h-52 w-full" />
          ) : violationsNamed.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-footnote">No violations in this period</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={violationsNamed.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-separator)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "var(--color-text-tertiary)" }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "var(--color-text-tertiary)" }} width={90} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="count" fill="var(--color-danger)" radius={[0, 4, 4, 0]} name="Violations" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </div>
  );
}
