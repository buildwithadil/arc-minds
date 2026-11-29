const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Convert snake_case keys to camelCase recursively (PostgreSQL returns snake_case)
function toCamel(obj: unknown): unknown {
  if (Array.isArray(obj)) return obj.map(toCamel);
  if (obj !== null && typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>).map(([k, v]) => [
        k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()),
        toCamel(v),
      ])
    );
  }
  return obj;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new ApiError(res.status, body.error || res.statusText);
  }

  const json = await res.json();
  return toCamel(json) as T;
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ officer: Officer }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    me: () => request<{ officer: Officer }>("/api/auth/me"),
    logout: () => request<{ success: boolean }>("/api/auth/logout", { method: "POST" }),
    changePassword: (currentPassword: string, newPassword: string) =>
      request<{ success: boolean }>("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
  },
  inspections: {
    list: (params?: Record<string, string>) => {
      const qs = params ? "?" + new URLSearchParams(params).toString() : "";
      return request<{ data: Inspection[]; total: number; page: number; pageSize: number }>(
        `/api/inspections${qs}`
      );
    },
    get: (id: string) => request<InspectionDetail>(`/api/inspections/${id}`),
    upload: (formData: FormData) =>
      fetch(`${API_URL}/api/inspections`, {
        method: "POST",
        credentials: "include",
        body: formData,
      }).then(async r => {
        if (!r.ok) throw new ApiError(r.status, (await r.json()).error);
        const json = await r.json();
        return toCamel(json) as { inspectionId: string; status: string };
      }),
    review: (id: string, decision: string, note?: string) =>
      request(`/api/inspections/${id}/review`, {
        method: "POST",
        body: JSON.stringify({ decision, note }),
      }),
    imageUrl: (id: string) => `${API_URL}/api/inspections/${id}/image`,
    reportUrl: (id: string) => `${API_URL}/api/inspections/${id}/report`,
  },
  analytics: {
    summary: () => request<AnalyticsSummary>("/api/analytics/summary"),
    trends: (period?: string) => {
      const qs = period ? `?period=${period}` : "";
      return request<TrendPoint[]>(`/api/analytics/trends${qs}`);
    },
    violations: (period?: string) => {
      const qs = period ? `?period=${period}` : "";
      return request<ViolationStat[]>(`/api/analytics/violations${qs}`);
    },
  },
  admin: {
    officers: () => request<OfficerAdmin[]>("/api/admin/officers"),
    createOfficer: (data: Record<string, string | undefined>) =>
      request("/api/admin/officers", { method: "POST", body: JSON.stringify(data) }),
    updateOfficer: (id: string, data: Record<string, unknown>) =>
      request(`/api/admin/officers/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    departments: () => request<Department[]>("/api/admin/departments"),
    createDepartment: (data: { name: string; state?: string }) =>
      request("/api/admin/departments", { method: "POST", body: JSON.stringify(data) }),
    invalidateSessions: (officerId: string) =>
      request<{ revoked: number }>(`/api/admin/officers/${officerId}/invalidate-sessions`, { method: "POST" }),
  },
};

// Types
export interface Officer {
  id: string; name: string; email: string; role: string;
}
export interface OfficerAdmin extends Officer {
  isActive: boolean; lastLogin: string | null; departmentName: string | null;
  departmentState: string | null; createdAt: string;
}
export interface Inspection {
  id: string; status: string; productName: string | null;
  productCategory: string | null; barcode?: string | null; category?: string | null;
  createdAt: string; updatedAt: string;
  officerName: string | null; processingTimeMs: number | null;
}
export interface Declaration {
  id: string; fieldName: string; rawValue: string | null;
  boundingBox: { x: number; y: number; w: number; h: number } | null;
  confidence: number | null;
}
export interface RuleResult {
  id: string; ruleId: string; ruleName?: string; passed: boolean; severity: string;
  reason: string | null; message?: string | null; declarationId: string | null;
}
export interface AuditEntry { action: string; timestamp: string; actor?: string; }
export interface InspectionDetail extends Inspection {
  imagePath: string; declarations: Declaration[]; ruleResults: RuleResult[];
  auditLog?: AuditEntry[];
}
export interface AnalyticsSummary {
  total: number; compliant: number; nonCompliant: number; needsReview: number;
  complianceRate: number; todayCount: number; pendingCount: number; avgProcessingMs: number;
}
export interface TrendPoint {
  date: string; total: number; compliant: number; nonCompliant: number; complianceRate: number;
}
export interface ViolationStat { ruleId: string; ruleName?: string; severity: string; count: number; }
export interface Department { id: string; name: string; state: string; officerCount?: number; }
