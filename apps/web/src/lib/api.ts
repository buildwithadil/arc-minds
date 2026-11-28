import type {
  LoginRequest,
  LoginResponse,
  CreateInspectionResponse,
  Inspection,
  CreateReviewRequest,
  OfficerReview,
  PaginatedResponse,
} from "@arc-minds/shared-types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("arc_token");
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as any).error || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export const api = {
  auth: {
    login: (data: LoginRequest) =>
      request<LoginResponse>("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
  },

  inspections: {
    list: (page = 1, pageSize = 20) =>
      request<PaginatedResponse<Partial<Inspection>>>(
        `/api/inspections?page=${page}&pageSize=${pageSize}`
      ),

    get: (id: string) => request<Inspection>(`/api/inspections/${id}`),

    upload: (file: File) => {
      const form = new FormData();
      form.append("image", file);
      return request<CreateInspectionResponse>("/api/inspections", {
        method: "POST",
        body: form,
      });
    },

    review: (id: string, data: CreateReviewRequest) =>
      request<OfficerReview>(`/api/inspections/${id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),

    reportUrl: (id: string) => `${API_URL}/api/inspections/${id}/report`,
  },
};
