"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import ImageViewer from "@/components/ImageViewer";
import DeclarationsTable from "@/components/DeclarationsTable";
import ReviewPanel from "@/components/ReviewPanel";
import type { Inspection, InspectionStatus, RuleResult } from "@arc-minds/shared-types";

const STATUS_LABEL: Record<InspectionStatus, { label: string; color: string }> = {
  processing: { label: "Processing", color: "bg-yellow-100 text-yellow-800" },
  compliant: { label: "Compliant", color: "bg-green-100 text-green-800" },
  non_compliant: { label: "Non-Compliant", color: "bg-red-100 text-red-800" },
  needs_review: { label: "Needs Review", color: "bg-orange-100 text-orange-800" },
};

export default function InspectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [hoveredField, setHoveredField] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInspection = useCallback(async () => {
    try {
      const data = await api.inspections.get(id);
      setInspection(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchInspection();
    // Poll while processing
    const interval = setInterval(() => {
      if (inspection?.status === "processing") {
        fetchInspection();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchInspection, inspection?.status]);

  if (loading) {
    return <div className="text-gray-500 text-center py-16">Loading inspection…</div>;
  }

  if (error || !inspection) {
    return <div className="text-red-600 text-center py-16">{error || "Inspection not found."}</div>;
  }

  const statusMeta = STATUS_LABEL[inspection.status as InspectionStatus];
  const violationCount = inspection.ruleResults?.filter((r: RuleResult) => !r.passed && r.severity === "violation").length;
  const warningCount = inspection.ruleResults?.filter((r: RuleResult) => !r.passed && r.severity === "warning").length;

  const imageUrl = `${process.env.NEXT_PUBLIC_API_URL}/inspections/${inspection.id}/image`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/inspections" className="text-blue-600 hover:underline text-sm">
              ← Queue
            </Link>
          </div>
          <h1 className="text-xl font-bold text-gray-900 font-mono">{inspection.id}</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Created {new Date(inspection.createdAt).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1.5 rounded-full text-sm font-semibold ${statusMeta?.color}`}>
            {statusMeta?.label}
          </span>
          <a
            href={api.inspections.reportUrl(inspection.id)}
            download
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Download Report (PDF)
          </a>
        </div>
      </div>

      {/* Stats */}
      {inspection.status !== "processing" && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Rules Checked</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{inspection.ruleResults?.length}</p>
          </div>
          <div className="bg-white border border-red-200 rounded-xl p-4">
            <p className="text-xs font-medium text-red-500 uppercase tracking-wide">Violations</p>
            <p className="text-2xl font-bold text-red-700 mt-1">{violationCount}</p>
          </div>
          <div className="bg-white border border-orange-200 rounded-xl p-4">
            <p className="text-xs font-medium text-orange-500 uppercase tracking-wide">Warnings</p>
            <p className="text-2xl font-bold text-orange-700 mt-1">{warningCount}</p>
          </div>
        </div>
      )}

      {inspection.status === "processing" && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-5 py-4 text-yellow-800 text-sm">
          Analysis in progress… this page will update automatically.
        </div>
      )}

      {/* Two-column layout: image left, table right */}
      {inspection.declarations && inspection.declarations.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div>
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Package Image</h2>
            <ImageViewer
              imageUrl={imageUrl}
              declarations={inspection.declarations}
              highlightField={hoveredField ?? undefined}
            />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Extracted Fields</h2>
            <DeclarationsTable
              declarations={inspection.declarations}
              ruleResults={inspection.ruleResults}
              onHover={setHoveredField}
            />
          </div>
        </div>
      )}

      {/* Rule results */}
      {inspection.ruleResults && inspection.ruleResults.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Rule Results</h2>
          <div className="space-y-2">
            {inspection.ruleResults.map((r: RuleResult) => (
              <div
                key={r.id}
                className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm ${
                  r.passed
                    ? "bg-green-50 border-green-200"
                    : r.severity === "violation"
                    ? "bg-red-50 border-red-200"
                    : "bg-orange-50 border-orange-200"
                }`}
              >
                <span className="text-lg leading-none">{r.passed ? "✓" : "✗"}</span>
                <div>
                  <span className="font-mono font-semibold text-gray-800">{r.ruleId}</span>
                  {!r.passed && r.severity && (
                    <span className={`ml-2 text-xs font-semibold uppercase px-1.5 py-0.5 rounded ${
                      r.severity === "violation" ? "bg-red-200 text-red-800" : "bg-orange-200 text-orange-800"
                    }`}>
                      {r.severity}
                    </span>
                  )}
                  {r.reason && <p className="text-gray-600 mt-0.5">{r.reason}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Review panel */}
      {["non_compliant", "needs_review"].includes(inspection.status) && (
        <ReviewPanel inspectionId={inspection.id} onReviewed={fetchInspection} />
      )}
    </div>
  );
}
