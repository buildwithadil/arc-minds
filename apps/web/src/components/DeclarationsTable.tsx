"use client";

import type { Declaration, RuleResult } from "@arc-minds/shared-types";

interface Props {
  declarations: Declaration[];
  ruleResults: RuleResult[];
  onHover?: (fieldName: string | null) => void;
}

export default function DeclarationsTable({ declarations, ruleResults, onHover }: Props) {
  const ruleByField = new Map<string, RuleResult[]>();
  for (const r of ruleResults) {
    const decl = declarations.find((d) => d.id === r.declarationId);
    if (decl) {
      const list = ruleByField.get(decl.fieldName) || [];
      list.push(r);
      ruleByField.set(decl.fieldName, list);
    }
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-gray-700">Field</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-700">Extracted Value</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-700">Confidence</th>
            <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {declarations.map((d) => {
            const rules = ruleByField.get(d.fieldName) || [];
            const failed = rules.filter((r) => !r.passed);
            const statusColor =
              failed.length === 0
                ? "text-green-700 bg-green-50"
                : failed.some((r) => r.severity === "violation")
                ? "text-red-700 bg-red-50"
                : "text-orange-700 bg-orange-50";

            return (
              <tr
                key={d.id}
                className="hover:bg-blue-50 cursor-pointer transition-colors"
                onMouseEnter={() => onHover?.(d.fieldName)}
                onMouseLeave={() => onHover?.(null)}
              >
                <td className="px-4 py-3 font-mono font-medium text-gray-800">{d.fieldName}</td>
                <td className="px-4 py-3 text-gray-600">{d.rawValue ?? <span className="text-gray-400 italic">not found</span>}</td>
                <td className="px-4 py-3 text-gray-500">
                  {d.confidence != null ? `${Math.round(d.confidence * 100)}%` : "—"}
                </td>
                <td className="px-4 py-3">
                  {rules.length === 0 ? (
                    <span className="text-gray-400 text-xs">no rules</span>
                  ) : (
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusColor}`}>
                      {failed.length === 0 ? "Pass" : failed[0].severity}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
