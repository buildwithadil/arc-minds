"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { api, Inspection } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";

const STATUS_TABS = [
  { label: "All",          value: "" },
  { label: "Compliant",    value: "compliant" },
  { label: "Non-Compliant",value: "non_compliant" },
  { label: "Pending",      value: "needs_review" },
  { label: "Processing",   value: "processing" },
  { label: "Error",        value: "error" },
];

const PAGE_SIZE = 20;

export default function InspectionsPage() {
  const [data, setData] = useState<Inspection[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearchChange = (v: string) => {
    setSearch(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setDebouncedSearch(v); setPage(1); }, 300);
  };

  const load = useCallback(async (s: string, q: string, p: number) => {
    setLoading(true);
    setError(false);
    try {
      const params: Record<string, string> = { page: String(p), pageSize: String(PAGE_SIZE) };
      if (s) params.status = s;
      if (q) params.search = q;
      const res = await api.inspections.list(params);
      setData(res.data);
      setTotal(res.total);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(status, debouncedSearch, page); }, [status, debouncedSearch, page, load]);
  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  const changeStatus = (v: string) => { setStatus(v); setPage(1); };
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-title text-[var(--color-text)]">Inspections</h1>
          <p className="text-footnote mt-1">{total.toLocaleString()} total records</p>
        </div>
        <Link href="/upload">
          <Button size="sm">+ New Inspection</Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Apple segmented pill tabs */}
        <div
          className="flex gap-0.5 p-1 rounded-[var(--radius-pill)] overflow-x-auto"
          style={{ background: "var(--color-fill-hover)" }}
        >
          {STATUS_TABS.map(tab => (
            <button
              key={tab.value}
              onClick={() => changeStatus(tab.value)}
              className="text-[11px] font-medium px-3 py-1.5 rounded-[var(--radius-pill)] transition-all duration-[var(--dur-fast)] whitespace-nowrap"
              style={
                status === tab.value
                  ? { background: "var(--color-brand)", color: "#fff" }
                  : { color: "var(--color-text-secondary)" }
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-xs">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5"
            fill="none" viewBox="0 0 24 24" stroke="var(--color-text-tertiary)" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="search"
            placeholder="Search by product name…"
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            className="w-full h-9 pl-9 pr-4 text-sm rounded-[var(--radius-pill)] outline-none transition-all duration-[var(--dur-fast)]"
            style={{
              background: "var(--color-fill)",
              border: "1px solid var(--color-border)",
              color: "var(--color-text)",
            }}
            onFocus={e => { e.target.style.background = "var(--color-surface)"; e.target.style.borderColor = "var(--color-brand)"; }}
            onBlur={e => { e.target.style.background = "var(--color-fill)"; e.target.style.borderColor = "var(--color-border)"; }}
          />
        </div>
      </div>

      {error && (
        <div
          className="rounded-[var(--radius-md)] px-4 py-3 text-sm"
          style={{ background: "var(--color-danger-bg)", color: "var(--color-danger)" }}
        >
          Failed to load inspections.{" "}
          <button onClick={() => load(status, debouncedSearch, page)} className="underline font-medium">Retry</button>
        </div>
      )}

      {/* Table */}
      <Card padding="none">
        {loading ? (
          <div>
            {[...Array(8)].map((_, i) => (
              <div key={i} className="px-5 py-4 flex items-center gap-4" style={i > 0 ? { borderTop: "1px solid var(--color-separator)" } : {}}>
                <Skeleton className="h-3.5 flex-1" />
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        ) : data.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-footnote mb-3">No inspections found</p>
            {(search || status) && (
              <button
                onClick={() => { setSearch(""); setDebouncedSearch(""); setStatus(""); setPage(1); }}
                className="text-xs text-[var(--color-brand)] hover:underline font-medium"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Header */}
            <div
              className="grid grid-cols-12 gap-4 px-5 py-2.5 rounded-t-[var(--radius-lg)]"
              style={{ background: "var(--color-fill)", borderBottom: "1px solid var(--color-separator)" }}
            >
              <span className="col-span-4 text-caption">Product</span>
              <span className="col-span-2 text-caption">Category</span>
              <span className="col-span-3 text-caption">Date</span>
              <span className="col-span-1 text-caption text-right">Time</span>
              <span className="col-span-2 text-caption text-right">Status</span>
            </div>
            <div>
              {data.map((insp, i) => (
                <Link
                  key={insp.id}
                  href={`/inspections/${insp.id}`}
                  className="grid grid-cols-12 gap-4 px-5 py-3.5 items-center hover:bg-[var(--color-fill)] transition-colors"
                  style={i > 0 ? { borderTop: "1px solid var(--color-separator)" } : {}}
                >
                  <div className="col-span-4 min-w-0">
                    <p className="text-[13px] font-medium text-[var(--color-text)] truncate">{insp.productName || "—"}</p>
                    {insp.barcode && <p className="text-[11px] font-mono text-[var(--color-text-tertiary)]">{insp.barcode}</p>}
                  </div>
                  <p className="col-span-2 text-footnote truncate">{insp.productCategory || insp.category || "—"}</p>
                  <p className="col-span-3 text-footnote">{formatDate(insp.createdAt)}</p>
                  <p className="col-span-1 text-[11px] font-mono text-[var(--color-text-tertiary)] text-right tabular-nums">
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
          <p className="text-footnote">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              Previous
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
