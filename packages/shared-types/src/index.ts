// API contract types shared between apps/web and apps/api
// Do not cross-import directly — always go through the HTTP API

// ── Enums ──────────────────────────────────────────────────────────────────

export type InspectionStatus =
  | "processing"
  | "compliant"
  | "non_compliant"
  | "needs_review";

export type RuleSeverity = "info" | "warning" | "violation";

export type ReviewDecision = "accepted" | "overridden";

// ── Vision Service (POST /extract response) ────────────────────────────────

export interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface OcrRegion {
  text: string;
  boundingBox: BoundingBox;
  confidence: number;
}

export interface ExtractResponse {
  regions: OcrRegion[];
  qualityFlags: string[]; // e.g. ["glare_detected", "blur_detected"]
}

// ── API: Declarations ──────────────────────────────────────────────────────

export interface Declaration {
  id: string;
  inspectionId: string;
  fieldName: string; // e.g. "mrp", "net_quantity", "mfg_date"
  rawValue: string | null;
  boundingBox: BoundingBox | null;
  confidence: number | null;
  createdAt: string;
}

// ── API: Rule Results ──────────────────────────────────────────────────────

export interface RuleResult {
  id: string;
  inspectionId: string;
  ruleId: string;
  passed: boolean;
  severity: RuleSeverity;
  reason: string;
  declarationId: string | null;
  createdAt: string;
}

// ── API: Inspections ───────────────────────────────────────────────────────

export interface Inspection {
  id: string;
  status: InspectionStatus;
  imagePath: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  declarations: Declaration[];
  ruleResults: RuleResult[];
}

export interface CreateInspectionResponse {
  inspectionId: string;
  status: InspectionStatus;
}

// ── API: Officer Review ────────────────────────────────────────────────────

export interface OfficerReview {
  id: string;
  inspectionId: string;
  officerId: string;
  decision: ReviewDecision;
  note: string | null;
  createdAt: string;
}

export interface CreateReviewRequest {
  decision: ReviewDecision;
  note?: string;
}

// ── API: Auth ──────────────────────────────────────────────────────────────

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  officer: {
    id: string;
    name: string;
    email: string;
  };
}

// ── API: Pagination ────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
