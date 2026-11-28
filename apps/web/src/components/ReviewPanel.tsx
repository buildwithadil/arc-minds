"use client";

import { useState } from "react";
import { api } from "@/lib/api";

interface Props {
  inspectionId: string;
  onReviewed: () => void;
}

export default function ReviewPanel({ inspectionId, onReviewed }: Props) {
  const [decision, setDecision] = useState<"accepted" | "overridden" | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!decision) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.inspections.review(inspectionId, { decision, note: note || undefined });
      onReviewed();
    } catch (e: any) {
      setError(e.message || "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
      <h3 className="font-semibold text-gray-900">Officer Review</h3>

      <div className="flex gap-3">
        <button
          onClick={() => setDecision("accepted")}
          className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
            decision === "accepted"
              ? "bg-green-600 border-green-600 text-white"
              : "border-green-300 text-green-700 hover:bg-green-50"
          }`}
        >
          Accept Results
        </button>
        <button
          onClick={() => setDecision("overridden")}
          className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
            decision === "overridden"
              ? "bg-orange-600 border-orange-600 text-white"
              : "border-orange-300 text-orange-700 hover:bg-orange-50"
          }`}
        >
          Override / Correct
        </button>
      </div>

      {decision && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Note {decision === "overridden" ? "(required — explain correction)" : "(optional)"}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder={
                decision === "overridden"
                  ? "e.g. OCR misread expiry date — corrected manually to 12/2026"
                  : "Optional note…"
              }
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
          )}

          <button
            onClick={handleSubmit}
            disabled={submitting || (decision === "overridden" && !note.trim())}
            className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-medium text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {submitting ? "Submitting…" : "Submit Review"}
          </button>
        </>
      )}
    </div>
  );
}
