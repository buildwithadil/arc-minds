"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api, InspectionDetail, RuleResult, ApiError, AuditEntry } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { SectionErrorBoundary } from "@/components/ui/SectionErrorBoundary";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

type Tab = "fields" | "rules" | "timeline";

function RuleRow({ rule }: { rule: RuleResult }) {
  return (
    <div
      className="flex items-start gap-3 px-4 py-3 rounded-[var(--radius-md)]"
      style={{
        background: rule.passed ? "var(--color-success-bg)" : "var(--color-danger-bg)",
        border: `1px solid ${rule.passed ? "var(--color-success-bg)" : "var(--color-danger-bg)"}`,
      }}
    >
      <div
        className="mt-0.5 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ background: rule.passed ? "var(--color-success)" : "var(--color-danger)" }}
      >
        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          {rule.passed
            ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
          }
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-mono text-[var(--color-text-tertiary)]">{rule.ruleId}</span>
          {rule.ruleName && <span className="text-[13px] font-medium text-[var(--color-text)]">{rule.ruleName}</span>}
        </div>
        {rule.reason && <p className="text-footnote mt-0.5">{rule.reason}</p>}
      </div>
    </div>
  );
}

export default function InspectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { officer } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [detail, setDetail] = useState<InspectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("fields");
  const [hoveredField, setHoveredField] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    api.inspections.get(id)
      .then(setDetail)
      .catch(err => toast(err instanceof ApiError ? err.message : "Failed to load", "error"))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!detail || detail.status !== "processing") return;
    const timer = setInterval(() => {
      api.inspections.get(id).then(d => {
        setDetail(d);
        if (d.status !== "processing") clearInterval(timer);
      }).catch(() => {});
    }, 3000);
    return () => clearInterval(timer);
  }, [detail?.status, id]);

  const drawCanvas = useCallback((hovered: string | null) => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !detail) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    ctx.drawImage(img, 0, 0);
    detail.declarations.forEach(decl => {
      if (!decl.boundingBox) return;
      const { x, y, w, h } = decl.boundingBox;
      const isHovered = hovered === decl.fieldName;
      ctx.strokeStyle = isHovered ? "var(--color-brand)" : "var(--color-success)";
      ctx.lineWidth = isHovered ? 2.5 : 1.5;
      ctx.fillStyle = isHovered ? "rgba(0,113,227,0.1)" : "rgba(27,158,91,0.08)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (isHovered) {
        ctx.fillStyle = "var(--color-brand)";
        ctx.font = "bold 13px system-ui, sans-serif";
        ctx.fillText(decl.fieldName, x + 4, y - 4);
      }
    });
  }, [detail]);

  useEffect(() => {
    if (!detail) return;
    const img = new Image();
    img.crossOrigin = "use-credentials";
    img.src = api.inspections.imageUrl(id);
    img.onload = () => { imgRef.current = img; drawCanvas(hoveredField); };
  }, [detail, id, drawCanvas]);

  useEffect(() => { drawCanvas(hoveredField); }, [hoveredField, drawCanvas]);

  const handleReview = async (action: "approve" | "flag") => {
    setReviewing(true);
    try {
      await api.inspections.review(id, action === "approve" ? "accepted" : "rejected");
      setDetail(d => d ? { ...d, status: action === "approve" ? "compliant" : "non_compliant" } : d);
      toast(action === "approve" ? "Marked compliant" : "Flagged as non-compliant", "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Review failed", "error");
    } finally {
      setReviewing(false);
    }
  };

  if (loading)
    return (
      <div className="space-y-5">
        <Skeleton className="h-7 w-56" />
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <Skeleton className="h-96 col-span-3" />
          <Skeleton className="h-96 col-span-2" />
        </div>
      </div>
    );

  if (!detail)
    return (
      <div className="text-center py-24">
        <p className="text-footnote">Inspection not found.</p>
        <Link href="/inspections" className="text-xs text-[var(--color-brand)] mt-2 inline-block hover:underline">Back to inspections</Link>
      </div>
    );

  const passed = detail.ruleResults.filter(r => r.passed).length;
  const failed = detail.ruleResults.filter(r => !r.passed).length;
  const canReview = officer?.role === "supervisor" || officer?.role === "admin";

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-footnote mb-1.5">
            <Link href="/inspections" className="hover:text-[var(--color-text)] transition-colors">Inspections</Link>
            <span>/</span>
            <span className="font-mono">{id.slice(0, 8)}</span>
          </div>
          <h1 className="text-title text-[var(--color-text)]">{detail.productName || "Unnamed Product"}</h1>
          <div className="flex items-center gap-3 mt-1.5">
            <StatusBadge status={detail.status} />
            <span className="text-footnote">{formatDate(detail.createdAt)}</span>
            {detail.productCategory && <span className="text-footnote">{detail.productCategory}</span>}
          </div>
        </div>
        <a
          href={api.inspections.reportUrl(id)}
          target="_blank"
          rel="noreferrer"
          className="flex-shrink-0 flex items-center gap-2 text-sm font-medium text-white px-4 py-2 rounded-[var(--radius-md)] transition-colors duration-[var(--dur-fast)] hover:opacity-90"
          style={{ background: "var(--color-text)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z" />
          </svg>
          PDF Report
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Canvas */}
        <div className="lg:col-span-3">
          <Card padding="sm">
            <div className="rounded-[var(--radius-md)] overflow-hidden" style={{ background: "var(--color-fill)" }}>
              {detail.status === "processing" ? (
                <div className="h-80 flex flex-col items-center justify-center gap-3">
                  <div className="w-7 h-7 rounded-full border-2 border-[var(--color-brand)] border-t-transparent animate-spin" />
                  <p className="text-footnote">Processing image…</p>
                </div>
              ) : (
                <canvas ref={canvasRef} className="w-full h-auto block" style={{ maxHeight: "520px" }} />
              )}
            </div>
            <div className="mt-3 flex gap-4 text-footnote">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm inline-block" style={{ background: "var(--color-success)" }} />
                Detected field
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm inline-block" style={{ background: "var(--color-brand)" }} />
                Hovered field
              </span>
            </div>
          </Card>
        </div>

        {/* Right panel */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          {/* Score row */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { value: passed, label: "Passed", color: "var(--color-success)" },
              { value: failed, label: "Failed", color: "var(--color-danger)" },
              { value: detail.declarations.length, label: "Fields", color: "var(--color-text)" },
            ].map(({ value, label, color }) => (
              <Card key={label} className="text-center py-3 px-2">
                <p className="text-xl font-bold" style={{ color }}>{value}</p>
                <p className="text-footnote mt-0.5">{label}</p>
              </Card>
            ))}
          </div>

          {/* Tab card */}
          <Card padding="none" className="flex-1 flex flex-col overflow-hidden">
            {/* Apple segmented tab bar */}
            <div
              className="flex m-2 p-0.5 rounded-[var(--radius-md)]"
              style={{ background: "var(--color-fill-hover)" }}
            >
              {(["fields", "rules", "timeline"] as Tab[]).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="flex-1 py-1.5 text-xs font-medium capitalize rounded-[var(--radius-sm)] transition-all duration-[var(--dur-fast)]"
                  style={
                    tab === t
                      ? { background: "var(--color-surface)", color: "var(--color-text)", boxShadow: "var(--shadow-xs)" }
                      : { color: "var(--color-text-secondary)" }
                  }
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1.5">
              {tab === "fields" && (
                detail.declarations.length === 0 ? (
                  <p className="text-footnote text-center py-8">
                    {detail.status === "processing" ? "Extracting fields…" : "No fields extracted"}
                  </p>
                ) : detail.declarations.map(decl => (
                  <div
                    key={decl.fieldName}
                    onMouseEnter={() => setHoveredField(decl.fieldName)}
                    onMouseLeave={() => setHoveredField(null)}
                    className="flex items-start gap-3 px-3 py-2.5 rounded-[var(--radius-md)] cursor-default transition-all duration-[var(--dur-fast)]"
                    style={{
                      border: `1px solid ${hoveredField === decl.fieldName ? "var(--color-brand-tint-hover)" : "var(--color-border)"}`,
                      background: hoveredField === decl.fieldName ? "var(--color-brand-tint)" : "var(--color-surface)",
                    }}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold text-[var(--color-text-secondary)] uppercase tracking-wide">{decl.fieldName}</p>
                      <p className="text-[13px] text-[var(--color-text)] mt-0.5 break-words">
                        {decl.rawValue || <span className="text-[var(--color-text-placeholder)] italic">Not found</span>}
                      </p>
                    </div>
                    {decl.confidence !== null && decl.confidence !== undefined && (
                      <span className="text-footnote flex-shrink-0">{Math.round(decl.confidence * 100)}%</span>
                    )}
                  </div>
                ))
              )}

              {tab === "rules" && (
                <SectionErrorBoundary label="compliance rules">
                  {detail.ruleResults.length === 0 ? (
                    <p className="text-footnote text-center py-8">
                      {detail.status === "processing" ? "Running compliance checks…" : "No rules checked yet"}
                    </p>
                  ) : detail.ruleResults.map(rule => (
                    <RuleRow key={rule.ruleId} rule={rule} />
                  ))}
                </SectionErrorBoundary>
              )}

              {tab === "timeline" && (
                <div className="space-y-3 py-1">
                  {detail.auditLog && detail.auditLog.length > 0 ? detail.auditLog.map((entry: AuditEntry, i: number) => (
                    <div key={i} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: "var(--color-brand)" }} />
                        {i < (detail.auditLog?.length ?? 0) - 1 && (
                          <div className="w-px flex-1 my-1" style={{ background: "var(--color-separator)" }} />
                        )}
                      </div>
                      <div className="pb-3">
                        <p className="text-[13px] font-medium text-[var(--color-text)]">{entry.action}</p>
                        <p className="text-footnote">{formatDate(entry.timestamp)}</p>
                        {entry.actor && <p className="text-footnote">{entry.actor}</p>}
                      </div>
                    </div>
                  )) : <p className="text-footnote text-center py-4">No timeline entries</p>}
                </div>
              )}
            </div>

            {/* Error CTA */}
            {detail.status === "error" && (
              <div className="p-3" style={{ borderTop: "1px solid var(--color-separator)" }}>
                <div className="text-center space-y-2 py-2">
                  <p className="text-[13px] font-semibold text-[var(--color-text)]">Processing Failed</p>
                  <p className="text-footnote">The image could not be processed. Try re-uploading with better lighting or a supported format.</p>
                  <Link href="/upload">
                    <Button variant="secondary" size="sm">Re-upload Image</Button>
                  </Link>
                </div>
              </div>
            )}

            {/* Review panel */}
            {canReview && (detail.status === "needs_review" || detail.status === "non_compliant") && (
              <div className="p-3 space-y-2" style={{ borderTop: "1px solid var(--color-separator)" }}>
                <p className="text-caption">Officer Review</p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleReview("approve")} loading={reviewing} className="flex-1">
                    Approve
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleReview("flag")} loading={reviewing} className="flex-1">
                    Flag
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
