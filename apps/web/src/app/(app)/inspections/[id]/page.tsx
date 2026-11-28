"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api, InspectionDetail, RuleResult, ApiError, AuditEntry } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { formatDate } from "@/lib/utils";

type Tab = "fields" | "rules" | "timeline";

function RuleRow({ rule }: { rule: RuleResult }) {
  const passed = rule.passed;
  return (
    <div className={[
      "flex items-start gap-3 px-4 py-3 rounded-xl border",
      passed ? "bg-green-50 border-green-100" : "bg-red-50 border-red-100",
    ].join(" ")}>
      <div className={[
        "mt-0.5 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0",
        passed ? "bg-green-500" : "bg-red-500",
      ].join(" ")}>
        {passed ? (
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-mono text-slate-400">{rule.ruleId}</span>
          {rule.ruleName && <span className="text-sm font-semibold text-slate-800">{rule.ruleName}</span>}
        </div>
        {rule.reason && <p className="text-xs text-slate-600 mt-1">{rule.reason}</p>}
      </div>
    </div>
  );
}

export default function InspectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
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

  const drawCanvas = (hovered: string | null = null) => {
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
      ctx.strokeStyle = isHovered ? "#1D4ED8" : "#16A34A";
      ctx.lineWidth = isHovered ? 3 : 2;
      ctx.fillStyle = isHovered ? "rgba(29,78,216,0.1)" : "rgba(22,163,74,0.08)";
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      if (isHovered) {
        ctx.fillStyle = "#1D4ED8";
        ctx.font = "bold 14px Inter, sans-serif";
        ctx.fillText(decl.fieldName, x + 4, y - 4);
      }
    });
  };

  useEffect(() => {
    if (!detail) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = api.inspections.imageUrl(id);
    img.onload = () => { imgRef.current = img; drawCanvas(hoveredField); };
  }, [detail, id]);

  useEffect(() => { drawCanvas(hoveredField); }, [hoveredField]);

  const handleReview = async (action: "approve" | "flag") => {
    setReviewing(true);
    try {
      const decision = action === "approve" ? "accepted" : "overridden";
      await api.inspections.review(id, decision);
      setDetail(d => d ? { ...d, status: action === "approve" ? "compliant" : "needs_review" } : d);
      toast(action === "approve" ? "Marked compliant" : "Flagged for follow-up", "success");
    } catch {
      toast("Review failed", "error");
    } finally {
      setReviewing(false);
    }
  };

  if (loading) return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 gap-6">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );

  if (!detail) return (
    <div className="text-center py-24">
      <p className="text-slate-500">Inspection not found.</p>
      <Link href="/inspections" className="text-blue-600 text-sm mt-2 hover:underline">Back to inspections</Link>
    </div>
  );

  const passed = detail.ruleResults.filter(r => r.passed).length;
  const failed = detail.ruleResults.filter(r => !r.passed).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
            <Link href="/inspections" className="hover:text-slate-600 transition-colors">Inspections</Link>
            <span>/</span>
            <span className="font-mono">{id.slice(0, 8)}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {detail.productName || "Unnamed Product"}
          </h1>
          <div className="flex items-center gap-3 mt-2">
            <StatusBadge status={detail.status} />
            <span className="text-xs text-slate-400">{formatDate(detail.createdAt)}</span>
            {detail.productCategory && <span className="text-xs text-slate-400">{detail.productCategory}</span>}
          </div>
        </div>
        <a
          href={api.inspections.reportUrl(id)}
          target="_blank"
          rel="noreferrer"
          className="flex-shrink-0 flex items-center gap-2 text-sm bg-slate-900 text-white px-4 py-2 rounded-xl font-medium hover:bg-slate-800 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z" />
          </svg>
          PDF Report
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Canvas */}
        <div className="lg:col-span-3">
          <Card padding="sm">
            <div className="rounded-xl overflow-hidden bg-slate-100">
              <canvas
                ref={canvasRef}
                className="w-full h-auto block"
                style={{ maxHeight: "520px", objectFit: "contain" }}
              />
            </div>
            <div className="mt-3 flex gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-green-500 inline-block" />Detected field
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-blue-600 inline-block" />Hovered field
              </span>
            </div>
          </Card>
        </div>

        {/* Right panel */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* Score summary */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="text-center">
              <p className="text-2xl font-bold text-green-600">{passed}</p>
              <p className="text-xs text-slate-500 mt-0.5">Passed</p>
            </Card>
            <Card className="text-center">
              <p className="text-2xl font-bold text-red-600">{failed}</p>
              <p className="text-xs text-slate-500 mt-0.5">Failed</p>
            </Card>
            <Card className="text-center">
              <p className="text-2xl font-bold text-slate-800">{detail.declarations.length}</p>
              <p className="text-xs text-slate-500 mt-0.5">Fields</p>
            </Card>
          </div>

          {/* Tabs */}
          <Card padding="none" className="flex-1 flex flex-col overflow-hidden">
            <div className="flex border-b border-slate-100">
              {(["fields", "rules", "timeline"] as Tab[]).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={[
                    "flex-1 py-3 text-xs font-semibold capitalize transition-colors",
                    tab === t ? "text-blue-700 border-b-2 border-blue-600" : "text-slate-400 hover:text-slate-600",
                  ].join(" ")}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {tab === "fields" && detail.declarations.map(decl => (
                <div
                  key={decl.fieldName}
                  onMouseEnter={() => setHoveredField(decl.fieldName)}
                  onMouseLeave={() => setHoveredField(null)}
                  className={[
                    "flex items-start gap-3 px-3 py-2.5 rounded-xl border cursor-default transition-all duration-100",
                    hoveredField === decl.fieldName
                      ? "border-blue-200 bg-blue-50"
                      : "border-slate-100 bg-white hover:bg-slate-50",
                  ].join(" ")}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-700">{decl.fieldName}</p>
                    <p className="text-sm text-slate-900 mt-0.5 break-words">
                      {decl.rawValue || <span className="text-slate-400 italic">Not found</span>}
                    </p>
                  </div>
                  {decl.confidence !== null && decl.confidence !== undefined && (
                    <span className="text-xs text-slate-400 flex-shrink-0">{Math.round(decl.confidence * 100)}%</span>
                  )}
                </div>
              ))}

              {tab === "rules" && detail.ruleResults.map(rule => (
                <RuleRow key={rule.ruleId} rule={rule} />
              ))}

              {tab === "timeline" && (
                <div className="space-y-3">
                  {detail.auditLog && detail.auditLog.length > 0 ? detail.auditLog.map((entry: AuditEntry, i: number) => (
                    <div key={i} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5" />
                        {i < (detail.auditLog?.length ?? 0) - 1 && <div className="w-px flex-1 bg-slate-100 my-1" />}
                      </div>
                      <div className="pb-3">
                        <p className="text-xs font-medium text-slate-800">{entry.action}</p>
                        <p className="text-xs text-slate-400">{formatDate(entry.timestamp)}</p>
                        {entry.actor && <p className="text-xs text-slate-400">{entry.actor}</p>}
                      </div>
                    </div>
                  )) : <p className="text-sm text-slate-400 text-center py-4">No timeline entries</p>}
                </div>
              )}
            </div>

            {/* Error CTA */}
            {detail.status === "error" && (
              <div className="border-t border-slate-100 p-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center space-y-2">
                  <p className="text-xs font-semibold text-slate-700">Processing Failed</p>
                  <p className="text-xs text-slate-500">The image could not be processed. This may be due to an unsupported format, poor image quality, or a temporary service error.</p>
                  <Link
                    href="/upload"
                    className="inline-block text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-4 py-2 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    Re-upload Image
                  </Link>
                </div>
              </div>
            )}
            {/* Review panel */}
            {(detail.status === "needs_review" || detail.status === "non_compliant") && (
              <div className="border-t border-slate-100 p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-700">Officer Review</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleReview("approve")}
                    loading={reviewing}
                    className="flex-1"
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => handleReview("flag")}
                    loading={reviewing}
                    className="flex-1"
                  >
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
