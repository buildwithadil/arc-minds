"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { api, Inspection } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDate } from "@/lib/utils";

const STATUS_TABS = [
  { label: "All", value: "" },
  { label: "Compliant", value: "compliant" },
  { label: "Non-Compliant", value: "non_compliant" },
  { label: "Pending", value: "needs_review" },
  { label: "Processing", value: "processing" },
  { label: "Error", value: "error" },
];

const PAGE_SIZE = 20;

export default function InspectionsPage() {
  const [data, setData] = useState<Inspection[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async (s: string, q: string, p: number) => {
    setLoading(true);
    const params: Record<string, string> = { page: String(p), pageSize: String(PAGE_SIZE) };
    if (s) params.status = s;
    if (q) params.search = q;
    const res = await api.inspections.list(params);
    setData(res.data);
    setTotal(res.total);
    setLoading(false);
  }, []);

  useEffect(() => { load(status, search, page); }, [status, search, page, load]);

  const changeStatus = (v: string) => { setStatus(v); setPage(1); };
  const changeSearch = (v: string) => { setSearch(v); setPage(1); };
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Inspections</h1>
          <p className="text-slate-500 text-sm mt-1">{total.toLocaleString()} total records</p>
        </div>
        <Link
          href="/upload"
          className="bg-blue-700 text-white text-sm px-4 py-2 rounded-xl font-semibold hover:bg-blue-800 transition-colors"
        >
          + New Inspection
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
          {STATUS_TABS.map(tab => (
            <button
              key={tab.value}
              onClick={() => changeStatus(tab.value)}
              className={[
                "text-xs font-medium px-3 py-1.5 rounded-lg transition-all duration-100",
                status === tab.value
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700",
              ].join(" ")}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-xs">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="search"
            placeholder="Search by product name…"
            value={search}
            onChange={e => changeSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      {/* Table */}
      <Card padding="none">
        {loading ? (
          <div className="divide-y divide-slate-50">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="px-6 py-4 flex items-center gap-4">
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : data.length === 0 ? (
          <div className="py-20 text-center">
            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-slate-500 text-sm">No inspections found</p>
            {(search || status) && (
              <button
                onClick={() => { setSearch(""); setStatus(""); setPage(1); }}
                className="text-xs text-blue-600 mt-2 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="grid grid-cols-12 gap-4 px-6 py-3 border-b border-slate-100 bg-slate-50 rounded-t-2xl">
              <span className="col-span-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">Product</span>
              <span className="col-span-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">Category</span>
              <span className="col-span-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Date</span>
              <span className="col-span-1 text-xs font-semibold text-slate-500 uppercase tracking-wide text-right">Time</span>
              <span className="col-span-2 text-xs font-semibold text-slate-500 uppercase tracking-wide text-right">Status</span>
            </div>
            <div className="divide-y divide-slate-50">
              {data.map(insp => (
                <Link
                  key={insp.id}
                  href={`/inspections/${insp.id}`}
                  className="grid grid-cols-12 gap-4 px-6 py-3.5 hover:bg-slate-50 transition-colors items-center"
                >
                  <div className="col-span-4 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{insp.productName || "—"}</p>
                    {insp.barcode && <p className="text-xs text-slate-400 font-mono">{insp.barcode}</p>}
                  </div>
                  <p className="col-span-2 text-sm text-slate-500 truncate">{insp.productCategory || insp.category || "—"}</p>
                  <p className="col-span-3 text-xs text-slate-500">{formatDate(insp.createdAt)}</p>
                  <p className="col-span-1 text-xs text-slate-400 text-right font-mono tabular-nums">
                    {insp.processingTimeMs ? `${(insp.processingTimeMs / 1000).toFixed(1)}s` : "—"}
                  </p>
                  <div className="col-span-2 flex justify-end">
                    <StatusBadge status={insp.status} />
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
