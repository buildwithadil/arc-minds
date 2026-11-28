"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Inspection, InspectionStatus } from "@arc-minds/shared-types";

const STATUS_STYLES: Record<InspectionStatus, string> = {
  processing: "bg-yellow-100 text-yellow-800",
  compliant: "bg-green-100 text-green-800",
  non_compliant: "bg-red-100 text-red-800",
  needs_review: "bg-orange-100 text-orange-800",
};

export default function InspectionsPage() {
  const [inspections, setInspections] = useState<Partial<Inspection>[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.inspections
      .list(page)
      .then((res) => {
        setInspections(res.data);
        setTotal(res.total);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page]);

  if (loading) {
    return <div className="text-gray-500 text-center py-16">Loading inspections…</div>;
  }

  if (error) {
    return <div className="text-red-600 text-center py-16">{error}</div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Inspection Queue</h1>
        <Link
          href="/upload"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + New Inspection
        </Link>
      </div>

      {inspections.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          No inspections yet.{" "}
          <Link href="/upload" className="text-blue-600 hover:underline">
            Upload your first package image.
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {inspections.map((insp) => (
            <Link
              key={insp.id}
              href={`/inspections/${insp.id}`}
              className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-sm transition-all"
            >
              <div>
                <p className="font-mono text-sm text-gray-700">{insp.id?.slice(0, 8)}…</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {insp.createdAt
                    ? new Date(insp.createdAt).toLocaleString("en-IN")
                    : ""}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                  STATUS_STYLES[insp.status as InspectionStatus] ?? "bg-gray-100 text-gray-600"
                }`}
              >
                {insp.status?.replace("_", " ")}
              </span>
            </Link>
          ))}
        </div>
      )}

      {total > 20 && (
        <div className="flex justify-center gap-3 mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 border rounded-lg text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-4 py-2 text-sm text-gray-600">Page {page}</span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={inspections.length < 20}
            className="px-4 py-2 border rounded-lg text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
