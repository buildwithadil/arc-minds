"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";

/* ─── Data ──────────────────────────────────────────────── */
const RULES = [
  { id: "R-01", field: "MRP",                   severity: "critical" },
  { id: "R-02", field: "Net Quantity",           severity: "critical" },
  { id: "R-03", field: "Manufacturing Date",     severity: "critical" },
  { id: "R-04", field: "Expiry Date",            severity: "warning" },
  { id: "R-05", field: "Manufacturer Name",      severity: "critical" },
  { id: "R-06", field: "Manufacturer Address",   severity: "critical" },
  { id: "R-07", field: "Consumer Care Number",   severity: "warning" },
  { id: "R-08", field: "Country of Origin",      severity: "info" },
  { id: "R-09", field: "FSSAI License No.",      severity: "critical" },
  { id: "R-10", field: "MRP Format (₹ symbol)",  severity: "critical" },
  { id: "R-11", field: "Date Format (DD/MM/YY)", severity: "warning" },
  { id: "R-12", field: "Unit Standard (SI)",     severity: "critical" },
];

const TEAM = [
  { name: "Adil Shaikh",   role: "AI & System Architecture", initial: "A", color: "#7C3AED", bg: "rgba(124,58,237,0.08)", skills: ["LLM Integration", "System Design", "FastAPI"] },
  { name: "Azka Mehreen",  role: "Frontend Development",     initial: "A", color: "#0071E3", bg: "rgba(0,113,227,0.08)",  skills: ["Next.js 14", "TypeScript", "Tailwind"] },
  { name: "Zaara Khan",    role: "UI/UX Design",             initial: "Z", color: "#EC4899", bg: "rgba(236,72,153,0.08)", skills: ["Figma", "Apple HIG", "Motion"] },
  { name: "Arib Chishty",  role: "Backend & Auth",           initial: "A", color: "#D97706", bg: "rgba(217,119,6,0.08)",  skills: ["Express.js", "bcrypt", "RBAC"] },
  { name: "Rehan Razvi",   role: "Database & API",           initial: "R", color: "#1B9E5B", bg: "rgba(27,158,91,0.08)",  skills: ["PostgreSQL 16", "REST", "pgvector"] },
  { name: "Aafras Khan",   role: "Analytics & DevOps",       initial: "A", color: "#EA580C", bg: "rgba(234,88,12,0.08)",  skills: ["Recharts", "CI/CD", "Monitoring"] },
];

const PIPELINE_STEPS = [
  { label: "Image Upload",      sub: "Multer · Express",       icon: "📷", ms: 50  },
  { label: "Preprocessing",     sub: "OpenCV · Python",        icon: "🔬", ms: 900 },
  { label: "OCR Extraction",    sub: "PaddleOCR",              icon: "📝", ms: 2200 },
  { label: "Field Mapping",     sub: "Claude Haiku LLM",       icon: "🤖", ms: 4100 },
  { label: "Rules Engine",      sub: "12 LM Rules · TypeScript", icon: "⚖️", ms: 5800 },
  { label: "Report Generation", sub: "PDFKit",                 icon: "📄", ms: 6900 },
];

const MOCK_PRODUCTS = [
  {
    name: "Tata Salt — Fine, 1 kg",
    fields: [
      { f: "MRP",                 v: "₹ 20.00",         ok: true  },
      { f: "Net Quantity",        v: "1 kg (1000 g)",   ok: true  },
      { f: "Manufacturing Date",  v: "10/2025",         ok: true  },
      { f: "Expiry Date",         v: "09/2026",         ok: true  },
      { f: "Manufacturer",        v: "Tata Consumer",   ok: true  },
      { f: "FSSAI License",       v: "10013022002809",  ok: true  },
    ],
    result: "compliant",
    passed: 12,
    failed: 0,
  },
  {
    name: "Generic Detergent, 500g",
    fields: [
      { f: "MRP",                 v: "Rs. 45",          ok: false },
      { f: "Net Quantity",        v: "500g",            ok: true  },
      { f: "Manufacturing Date",  v: "Not found",       ok: false },
      { f: "Expiry Date",         v: "Not found",       ok: false },
      { f: "Manufacturer",        v: "Local Mfg.",      ok: true  },
      { f: "FSSAI License",       v: "Not applicable",  ok: true  },
    ],
    result: "non_compliant",
    passed: 7,
    failed: 5,
  },
  {
    name: "Paracetamol Tablets, 10×10",
    fields: [
      { f: "MRP",                 v: "₹ 36.00",         ok: true  },
      { f: "Net Quantity",        v: "10×10 Tablets",   ok: true  },
      { f: "Manufacturing Date",  v: "03/2025",         ok: true  },
      { f: "Expiry Date",         v: "02/2027",         ok: true  },
      { f: "Manufacturer",        v: "Cipla Ltd.",      ok: true  },
      { f: "Batch No.",           v: "BX2503A",         ok: true  },
    ],
    result: "needs_review",
    passed: 11,
    failed: 1,
  },
];

/* ─── Hooks ─────────────────────────────────────────────── */
function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

function useCounter(target: number, active: boolean, duration = 1200) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = performance.now();
    const raf = (ts: number) => {
      const p = Math.min((ts - start) / duration, 1);
      setVal(Math.round(p * p * target)); // ease-in-quad
      if (p < 1) requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }, [active, target, duration]);
  return val;
}

/* ─── Sub-components ────────────────────────────────────── */
function FadeIn({ children, delay = 0, className = "" }: {
  children: React.ReactNode; delay?: number; className?: string;
}) {
  const { ref, inView } = useInView();
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "translateY(0)" : "translateY(28px)",
        transition: `opacity 0.6s ease ${delay}ms, transform 0.6s ease ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/* Dashboard UI mockup ─────────────────────────────────── */
function DashboardMockup() {
  return (
    <div
      className="rounded-2xl overflow-hidden shadow-2xl border border-white/20 w-full"
      style={{ background: "#F5F5F7", fontFamily: "system-ui, sans-serif" }}
    >
      {/* Browser chrome */}
      <div
        className="flex items-center gap-2 px-4 py-3"
        style={{ background: "#E8E8ED", borderBottom: "1px solid rgba(0,0,0,0.1)" }}
      >
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-400" />
          <div className="w-3 h-3 rounded-full bg-yellow-400" />
          <div className="w-3 h-3 rounded-full bg-green-400" />
        </div>
        <div
          className="flex-1 mx-4 h-6 rounded-md flex items-center px-3 text-xs"
          style={{ background: "white", color: "#86868B" }}
        >
          arcminds.gov.in/dashboard
        </div>
      </div>
      {/* App */}
      <div className="flex" style={{ height: 340 }}>
        {/* Sidebar */}
        <div
          className="flex flex-col py-3 px-2 gap-1 flex-shrink-0"
          style={{ width: 140, background: "rgba(255,255,255,0.8)", borderRight: "1px solid rgba(0,0,0,0.08)" }}
        >
          <div className="flex items-center gap-1.5 px-2 py-2 mb-2">
            <div className="w-5 h-5 rounded bg-[#0071E3] flex items-center justify-center">
              <span className="text-white text-[8px] font-bold">AM</span>
            </div>
            <span className="text-[9px] font-bold" style={{ color: "#1D1D1F" }}>ARC MINDS</span>
          </div>
          {["Dashboard", "New Inspection", "Inspections", "Analytics"].map((item, i) => (
            <div
              key={item}
              className="px-2 py-1.5 rounded text-[9px] font-medium flex items-center gap-1.5"
              style={i === 0
                ? { background: "rgba(0,113,227,0.1)", color: "#0071E3" }
                : { color: "#6E6E73" }}
            >
              <div className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{
                background: i === 0 ? "#0071E3" : "rgba(0,0,0,0.1)"
              }} />
              {item}
            </div>
          ))}
          <div className="mt-auto">
            <div className="px-2 py-1.5 flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full bg-[rgba(0,113,227,0.1)] flex items-center justify-center">
                <span className="text-[7px] font-bold text-[#0071E3]">R</span>
              </div>
              <div>
                <p className="text-[8px] font-medium" style={{ color: "#1D1D1F" }}>Riya Sharma</p>
                <p className="text-[7px]" style={{ color: "#86868B" }}>officer</p>
              </div>
            </div>
          </div>
        </div>
        {/* Main */}
        <div className="flex-1 p-4 overflow-hidden" style={{ background: "#F5F5F7" }}>
          <p className="text-[11px] font-semibold mb-3" style={{ color: "#1D1D1F", letterSpacing: "-0.01em" }}>Dashboard</p>
          {/* Stat row */}
          <div className="grid grid-cols-4 gap-2 mb-3">
            {[
              { label: "Total", value: "1,284", color: "#1D1D1F" },
              { label: "Compliant", value: "89%", color: "#1B9E5B" },
              { label: "Pending", value: "43", color: "#C07E00" },
              { label: "Avg Time", value: "7.2s", color: "#0071E3" },
            ].map(s => (
              <div
                key={s.label}
                className="rounded-lg p-2.5"
                style={{ background: "white", border: "1px solid rgba(0,0,0,0.08)" }}
              >
                <p className="text-[7px] mb-1" style={{ color: "#86868B", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</p>
                <p className="text-[13px] font-bold" style={{ color: s.color }}>{s.value}</p>
              </div>
            ))}
          </div>
          {/* Mini chart */}
          <div
            className="rounded-lg p-3 mb-3"
            style={{ background: "white", border: "1px solid rgba(0,0,0,0.08)" }}
          >
            <p className="text-[8px] font-semibold mb-2" style={{ color: "#1D1D1F" }}>Inspections Over Time</p>
            <svg width="100%" height="52" viewBox="0 0 320 52">
              <defs>
                <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1B9E5B" stopOpacity="0.15" />
                  <stop offset="100%" stopColor="#1B9E5B" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* Grid */}
              {[8, 24, 40].map(y => (
                <line key={y} x1="0" y1={y} x2="320" y2={y} stroke="rgba(0,0,0,0.05)" strokeWidth="1" />
              ))}
              {/* Area fill */}
              <path d="M0,42 C20,38 40,20 60,22 C80,24 100,30 120,18 C140,6 160,28 180,22 C200,16 220,8 240,12 C260,16 280,10 320,8 L320,52 L0,52 Z"
                fill="url(#cg)" />
              {/* Line */}
              <path d="M0,42 C20,38 40,20 60,22 C80,24 100,30 120,18 C140,6 160,28 180,22 C200,16 220,8 240,12 C260,16 280,10 320,8"
                fill="none" stroke="#1B9E5B" strokeWidth="1.5" />
              {/* Non-compliant dashed */}
              <path d="M0,48 C20,46 40,42 60,44 C80,46 100,40 120,42 C140,44 160,38 180,40 C200,42 220,36 240,38 C260,40 280,34 320,36"
                fill="none" stroke="#FF3B30" strokeWidth="1" strokeDasharray="4 2" />
            </svg>
          </div>
          {/* Mini inspection list */}
          <div
            className="rounded-lg overflow-hidden"
            style={{ background: "white", border: "1px solid rgba(0,0,0,0.08)" }}
          >
            {[
              { name: "Tata Salt 1kg", status: "compliant", time: "6.2s" },
              { name: "Generic Detergent", status: "non_compliant", time: "7.8s" },
              { name: "Paracetamol 10×10", status: "needs_review", time: "5.1s" },
            ].map((row, i) => (
              <div
                key={i}
                className="flex items-center justify-between px-3 py-2"
                style={i > 0 ? { borderTop: "1px solid rgba(0,0,0,0.05)" } : {}}
              >
                <span className="text-[8px] font-medium truncate flex-1 mr-2" style={{ color: "#1D1D1F" }}>{row.name}</span>
                <span className="text-[7px] mr-2 font-mono" style={{ color: "#86868B" }}>{row.time}</span>
                <span
                  className="text-[7px] font-medium px-1.5 py-0.5 rounded-full"
                  style={{
                    background: row.status === "compliant" ? "rgba(27,158,91,0.1)" : row.status === "non_compliant" ? "rgba(255,59,48,0.1)" : "rgba(192,126,0,0.1)",
                    color: row.status === "compliant" ? "#1B9E5B" : row.status === "non_compliant" ? "#FF3B30" : "#C07E00",
                  }}
                >
                  {row.status === "compliant" ? "Compliant" : row.status === "non_compliant" ? "Non-Compliant" : "Review"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* Inspection detail mockup ─────────────────────────────── */
function DetailMockup() {
  return (
    <div
      className="rounded-2xl overflow-hidden shadow-2xl border border-white/10 w-full"
      style={{ background: "#F5F5F7", fontFamily: "system-ui, sans-serif" }}
    >
      <div className="flex items-center gap-2 px-4 py-2.5" style={{ background: "#E8E8ED", borderBottom: "1px solid rgba(0,0,0,0.1)" }}>
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
        </div>
        <div className="flex-1 mx-3 h-5 rounded flex items-center px-2 text-[9px]" style={{ background: "white", color: "#86868B" }}>
          arcminds.gov.in/inspections/f4a2…
        </div>
      </div>
      <div className="p-4 space-y-3" style={{ background: "#F5F5F7" }}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[9px] mb-0.5" style={{ color: "#86868B" }}>Inspections / f4a2b1c</p>
            <p className="text-[13px] font-semibold" style={{ color: "#1D1D1F" }}>Tata Salt — Fine, 1 kg</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[8px] font-medium px-1.5 py-0.5 rounded-full" style={{ background: "rgba(27,158,91,0.1)", color: "#1B9E5B" }}>Compliant</span>
              <span className="text-[8px]" style={{ color: "#86868B" }}>2 min ago · Food & Beverages</span>
            </div>
          </div>
          <div className="text-[8px] font-medium px-2 py-1.5 rounded-lg text-white" style={{ background: "#1D1D1F" }}>PDF Report</div>
        </div>
        <div className="grid grid-cols-5 gap-2">
          <div className="col-span-3 rounded-lg overflow-hidden" style={{ background: "#E8E8ED", height: 110, position: "relative" }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="w-20 h-28 rounded border-2 flex flex-col items-center justify-center gap-1"
                style={{ borderColor: "#0071E3", background: "rgba(0,113,227,0.05)" }}
              >
                <div className="text-[6px] font-bold" style={{ color: "#1D1D1F" }}>TATA SALT</div>
                <div className="text-[5px]" style={{ color: "#6E6E73" }}>Net Qty: 1 kg</div>
                <div className="text-[5px]" style={{ color: "#6E6E73" }}>MRP: ₹20.00</div>
                {/* Bounding boxes */}
                <div className="absolute" style={{ top: 8, left: 4, right: 4, height: 10, border: "1.5px solid #1B9E5B", background: "rgba(27,158,91,0.1)" }} />
                <div className="absolute" style={{ top: 24, left: 4, right: 4, height: 8, border: "1.5px solid #1B9E5B", background: "rgba(27,158,91,0.1)" }} />
              </div>
            </div>
          </div>
          <div className="col-span-2 space-y-1.5">
            <div className="grid grid-cols-3 gap-1">
              {[{ v: "12", l: "Passed", c: "#1B9E5B" }, { v: "0", l: "Failed", c: "#FF3B30" }, { v: "6", l: "Fields", c: "#1D1D1F" }].map(s => (
                <div key={s.l} className="rounded p-1 text-center" style={{ background: "white", border: "1px solid rgba(0,0,0,0.08)" }}>
                  <p className="text-[10px] font-bold" style={{ color: s.c }}>{s.v}</p>
                  <p className="text-[6px]" style={{ color: "#86868B" }}>{s.l}</p>
                </div>
              ))}
            </div>
            {[
              { f: "MRP", v: "₹ 20.00", ok: true },
              { f: "Net Qty", v: "1 kg", ok: true },
              { f: "Mfg Date", v: "10/2025", ok: true },
              { f: "FSSAI", v: "10013022", ok: true },
            ].map(r => (
              <div key={r.f} className="flex items-center gap-1 px-1.5 py-1 rounded" style={{ background: "white", border: "1px solid rgba(0,0,0,0.06)" }}>
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0 flex items-center justify-center" style={{ background: r.ok ? "#1B9E5B" : "#FF3B30" }}>
                  <span className="text-white" style={{ fontSize: 5 }}>✓</span>
                </div>
                <span className="text-[7px] font-medium flex-shrink-0 w-10" style={{ color: "#6E6E73" }}>{r.f}</span>
                <span className="text-[7px] font-medium truncate" style={{ color: "#1D1D1F" }}>{r.v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* Architecture SVG ───────────────────────────────────────── */
function ArchDiagram() {
  return (
    <svg viewBox="0 0 760 240" className="w-full" style={{ maxHeight: 240 }}>
      {/* Defs */}
      <defs>
        <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="rgba(0,113,227,0.5)" />
        </marker>
        <marker id="arr2" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="rgba(27,158,91,0.6)" />
        </marker>
      </defs>

      {/* Boxes */}
      {/* Browser */}
      <rect x="10" y="80" width="90" height="52" rx="8" fill="white" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
      <text x="55" y="102" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1D1D1F">Browser</text>
      <text x="55" y="116" textAnchor="middle" fontSize="8" fill="#86868B">Next.js 14</text>
      <text x="55" y="128" textAnchor="middle" fontSize="8" fill="#0071E3">App Router</text>

      {/* API */}
      <rect x="160" y="60" width="100" height="90" rx="8" fill="white" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
      <text x="210" y="85" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1D1D1F">API Server</text>
      <text x="210" y="100" textAnchor="middle" fontSize="8" fill="#86868B">Node.js / Express</text>
      <rect x="174" y="108" width="72" height="16" rx="4" fill="rgba(0,113,227,0.08)" />
      <text x="210" y="119" textAnchor="middle" fontSize="7.5" fill="#0071E3">Auth · Routes</text>
      <rect x="174" y="128" width="72" height="16" rx="4" fill="rgba(0,113,227,0.08)" />
      <text x="210" y="139" textAnchor="middle" fontSize="7.5" fill="#0071E3">Rules Engine</text>

      {/* Vision */}
      <rect x="330" y="30" width="100" height="70" rx="8" fill="white" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
      <text x="380" y="55" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1D1D1F">Vision Service</text>
      <text x="380" y="68" textAnchor="middle" fontSize="8" fill="#86868B">FastAPI · Python</text>
      <text x="380" y="82" textAnchor="middle" fontSize="8" fill="#86868B">OpenCV · PaddleOCR</text>
      <text x="380" y="96" textAnchor="middle" fontSize="8" fill="#C07E00">Port 8000</text>

      {/* Claude */}
      <rect x="330" y="130" width="100" height="60" rx="8" fill="#1D1D1F" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
      <text x="380" y="155" textAnchor="middle" fontSize="10" fontWeight="600" fill="white">Claude AI</text>
      <text x="380" y="168" textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.6)">Haiku 4.5 LLM</text>
      <text x="380" y="181" textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.4)">Field Extraction</text>

      {/* PostgreSQL */}
      <rect x="510" y="80" width="100" height="52" rx="8" fill="white" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
      <text x="560" y="102" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1D1D1F">PostgreSQL 16</text>
      <text x="560" y="116" textAnchor="middle" fontSize="8" fill="#86868B">Inspections · Sessions</text>
      <text x="560" y="128" textAnchor="middle" fontSize="8" fill="#86868B">Audit Logs</text>

      {/* File Store */}
      <rect x="640" y="80" width="100" height="52" rx="8" fill="white" stroke="rgba(0,0,0,0.1)" strokeWidth="1" />
      <text x="690" y="102" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1D1D1F">File Store</text>
      <text x="690" y="116" textAnchor="middle" fontSize="8" fill="#86868B">Package Images</text>
      <text x="690" y="128" textAnchor="middle" fontSize="8" fill="#86868B">PDF Reports</text>

      {/* Arrows */}
      <line x1="100" y1="106" x2="158" y2="106" stroke="rgba(0,113,227,0.5)" strokeWidth="1.5" markerEnd="url(#arr)" />
      <text x="130" y="99" textAnchor="middle" fontSize="7" fill="#0071E3">REST</text>

      <line x1="260" y1="80" x2="328" y2="68" stroke="rgba(0,113,227,0.5)" strokeWidth="1.5" markerEnd="url(#arr)" />
      <text x="290" y="68" textAnchor="middle" fontSize="7" fill="#0071E3">HTTP</text>

      <line x1="260" y1="130" x2="328" y2="155" stroke="rgba(0,0,0,0.3)" strokeWidth="1.5" markerEnd="url(#arr2)" />
      <text x="290" y="150" textAnchor="middle" fontSize="7" fill="#6E6E73">Anthropic</text>

      <line x1="310" y1="106" x2="508" y2="106" stroke="rgba(27,158,91,0.5)" strokeWidth="1.5" markerEnd="url(#arr2)" strokeDasharray="4 2" />
      <text x="410" y="99" textAnchor="middle" fontSize="7" fill="#1B9E5B">pool.query</text>

      <line x1="610" y1="106" x2="638" y2="106" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" markerEnd="url(#arr2)" />
      <text x="625" y="99" textAnchor="middle" fontSize="7" fill="#86868B">fs</text>

      {/* Labels */}
      <text x="55" y="210" textAnchor="middle" fontSize="8" fill="#86868B">Client</text>
      <text x="210" y="210" textAnchor="middle" fontSize="8" fill="#86868B">Port 4000</text>
      <text x="380" y="210" textAnchor="middle" fontSize="8" fill="#86868B">Microservices</text>
      <text x="560" y="210" textAnchor="middle" fontSize="8" fill="#86868B">Database</text>
      <text x="690" y="210" textAnchor="middle" fontSize="8" fill="#86868B">Storage</text>
    </svg>
  );
}

/* Interactive Demo ─────────────────────────────────────── */
function InteractiveDemo() {
  const [selected, setSelected] = useState(0);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(-1);
  const [done, setDone] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runDemo = useCallback((idx: number) => {
    setSelected(idx);
    setDone(false);
    setStep(-1);
    setRunning(true);
    if (timerRef.current) clearTimeout(timerRef.current);

    // Animate each step sequentially
    PIPELINE_STEPS.forEach((s, i) => {
      timerRef.current = setTimeout(() => {
        setStep(i);
        if (i === PIPELINE_STEPS.length - 1) {
          setTimeout(() => { setRunning(false); setDone(true); }, 600);
        }
      }, s.ms);
    });
  }, []);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const product = MOCK_PRODUCTS[selected];

  return (
    <div
      className="rounded-2xl overflow-hidden border"
      style={{ background: "white", borderColor: "rgba(0,0,0,0.08)" }}
    >
      {/* Product picker */}
      <div
        className="px-6 py-4 flex items-center justify-between flex-wrap gap-3"
        style={{ borderBottom: "1px solid rgba(0,0,0,0.07)" }}
      >
        <p className="text-[13px] font-semibold" style={{ color: "#1D1D1F" }}>Live Compliance Demo</p>
        <div className="flex gap-2">
          {MOCK_PRODUCTS.map((p, i) => (
            <button
              key={i}
              onClick={() => runDemo(i)}
              className="text-xs font-medium px-3 py-1.5 rounded-full transition-all duration-150"
              style={selected === i
                ? { background: "#0071E3", color: "white" }
                : { background: "rgba(0,0,0,0.05)", color: "#6E6E73" }}
            >
              {p.name.split("—")[0].split(",")[0].trim()}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 grid md:grid-cols-2 gap-6">
        {/* Pipeline */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "#86868B" }}>AI Pipeline</p>
            {!running && !done && (
              <button
                onClick={() => runDemo(selected)}
                className="text-xs font-semibold px-3 py-1.5 rounded-full text-white transition-all active:scale-95"
                style={{ background: "#0071E3" }}
              >
                ▶ Run Scan
              </button>
            )}
            {running && (
              <span className="text-xs font-medium flex items-center gap-1.5" style={{ color: "#0071E3" }}>
                <span className="inline-block w-2 h-2 rounded-full animate-pulse" style={{ background: "#0071E3" }} />
                Processing…
              </span>
            )}
            {done && (
              <span
                className="text-xs font-semibold px-2 py-1 rounded-full"
                style={{
                  background: product.result === "compliant" ? "rgba(27,158,91,0.1)" : product.result === "non_compliant" ? "rgba(255,59,48,0.1)" : "rgba(192,126,0,0.1)",
                  color: product.result === "compliant" ? "#1B9E5B" : product.result === "non_compliant" ? "#FF3B30" : "#C07E00",
                }}
              >
                {product.result === "compliant" ? "✓ Compliant" : product.result === "non_compliant" ? "✗ Non-Compliant" : "⚠ Needs Review"}
              </span>
            )}
          </div>
          <div className="space-y-2">
            {PIPELINE_STEPS.map((s, i) => {
              const isDone = step >= i;
              const isActive = step === i && running;
              return (
                <div
                  key={i}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300"
                  style={{
                    background: isDone ? "rgba(27,158,91,0.06)" : isActive ? "rgba(0,113,227,0.05)" : "rgba(0,0,0,0.02)",
                    border: `1px solid ${isDone ? "rgba(27,158,91,0.15)" : isActive ? "rgba(0,113,227,0.15)" : "rgba(0,0,0,0.05)"}`,
                  }}
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-300"
                    style={{
                      background: isDone ? "#1B9E5B" : isActive ? "#0071E3" : "rgba(0,0,0,0.06)",
                    }}
                  >
                    {isDone ? (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : isActive ? (
                      <div className="w-2.5 h-2.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <span className="text-[8px] font-bold" style={{ color: "#86868B" }}>{i + 1}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium" style={{ color: isDone ? "#1D1D1F" : "#6E6E73" }}>{s.label}</p>
                    <p className="text-[10px]" style={{ color: "#86868B" }}>{s.sub}</p>
                  </div>
                  <span className="text-[9px] font-mono" style={{ color: "#AEAEB2" }}>{s.ms}ms</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Results */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider mb-4" style={{ color: "#86868B" }}>Extracted Fields</p>
          {!done ? (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
                style={{ background: "rgba(0,113,227,0.06)" }}
              >
                📦
              </div>
              <p className="text-[13px] font-medium" style={{ color: "#1D1D1F" }}>{product.name}</p>
              <p className="text-[11px]" style={{ color: "#86868B" }}>
                {running ? "Scanning label…" : "Press Run Scan to start"}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {product.fields.map((f, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl"
                  style={{
                    background: f.ok ? "rgba(27,158,91,0.05)" : "rgba(255,59,48,0.05)",
                    border: `1px solid ${f.ok ? "rgba(27,158,91,0.12)" : "rgba(255,59,48,0.12)"}`,
                    animation: `fadeIn 0.3s ease ${i * 60}ms both`,
                  }}
                >
                  <div
                    className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: f.ok ? "#1B9E5B" : "#FF3B30" }}
                  >
                    <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={3}>
                      {f.ok
                        ? <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        : <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />}
                    </svg>
                  </div>
                  <span className="text-[11px] font-medium w-28 flex-shrink-0" style={{ color: "#6E6E73" }}>{f.f}</span>
                  <span className="text-[11px] font-medium flex-1 truncate" style={{ color: "#1D1D1F" }}>{f.v}</span>
                </div>
              ))}
              <div
                className="mt-3 px-4 py-3 rounded-xl flex items-center justify-between"
                style={{
                  background: product.result === "compliant" ? "rgba(27,158,91,0.08)" : product.result === "non_compliant" ? "rgba(255,59,48,0.08)" : "rgba(192,126,0,0.08)",
                  border: `1px solid ${product.result === "compliant" ? "rgba(27,158,91,0.2)" : product.result === "non_compliant" ? "rgba(255,59,48,0.2)" : "rgba(192,126,0,0.2)"}`,
                }}
              >
                <span className="text-[12px] font-semibold" style={{ color: "#1D1D1F" }}>
                  {product.passed} passed · {product.failed} failed
                </span>
                <span
                  className="text-[11px] font-bold px-2.5 py-1 rounded-full"
                  style={{
                    background: product.result === "compliant" ? "#1B9E5B" : product.result === "non_compliant" ? "#FF3B30" : "#C07E00",
                    color: "white",
                  }}
                >
                  {product.result === "compliant" ? "COMPLIANT" : product.result === "non_compliant" ? "VIOLATION" : "REVIEW"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* Compliance Orbit — CTA visual ────────────────────────── */
function ComplianceOrbit() {
  const rules = ["MRP", "Net Qty", "Mfg Date", "Exp Date", "FSSAI No.", "Country"];
  return (
    <div className="relative mx-auto" style={{ width: 300, height: 300 }}>
      {/* Outer ring */}
      <div className="absolute inset-0 rounded-full" style={{ border: "1px solid rgba(0,113,227,0.1)" }} />
      {/* Middle ring */}
      <div className="absolute rounded-full" style={{ inset: 44, border: "1px solid rgba(0,113,227,0.18)" }} />
      {/* Pulsing center glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
        style={{ width: 130, height: 130, background: "radial-gradient(circle, rgba(0,113,227,0.18) 0%, transparent 70%)", animation: "glow-pulse 2.4s ease-in-out infinite" }}
      />
      {/* Center badge */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full flex items-center justify-center z-10"
        style={{ background: "linear-gradient(135deg, #0071E3, #0055CC)", boxShadow: "0 0 40px rgba(0,113,227,0.5), 0 0 80px rgba(0,113,227,0.2)" }}
      >
        <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      {/* Orbiting rule chips */}
      {rules.map((rule, i) => (
        <div
          key={rule}
          className="absolute top-1/2 left-1/2 pointer-events-none"
          style={{
            animation: `orbit-rule 24s linear ${-(i / 6) * 24}s infinite`,
            transformOrigin: "0 0",
            willChange: "transform",
          }}
        >
          <div
            className="flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap"
            style={{
              transform: "translate(-50%, -50%)",
              background: "rgba(27,158,91,0.14)",
              color: "#1B9E5B",
              border: "1px solid rgba(27,158,91,0.28)",
              backdropFilter: "blur(4px)",
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: "#1B9E5B" }} />
            {rule}
          </div>
        </div>
      ))}
      {/* Scan arc — decorative rotating arc */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 300 300">
        <circle
          cx="150" cy="150" r="130"
          fill="none"
          stroke="rgba(0,113,227,0.25)"
          strokeWidth="1.5"
          strokeDasharray="40 20"
          style={{ animation: "orbit-rule 8s linear infinite", transformOrigin: "150px 150px" }}
        />
      </svg>
    </div>
  );
}

/* Team Section ─────────────────────────────────────────── */
function TeamSection() {
  const [hovered, setHovered] = useState<string | null>(null);
  const [mouse, setMouse] = useState({ x: 0.5, y: 0.5 });

  const handleSectionMouse = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMouse({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height });
  };

  const tilt = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const rx = ((e.clientY - rect.top - rect.height / 2) / rect.height) * -14;
    const ry = ((e.clientX - rect.left - rect.width / 2) / rect.width) * 14;
    el.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.04)`;
    el.style.transition = "transform 0.08s ease";
  };

  const resetTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = "perspective(700px) rotateX(0deg) rotateY(0deg) scale(1)";
    e.currentTarget.style.transition = "transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)";
  };

  const FEATURED = new Set([0, 5]);

  return (
    <section
      className="relative overflow-hidden"
      style={{ background: "#F5F5F7" }}
      onMouseMove={handleSectionMouse}
    >
      {/* Cursor-following glow spotlight */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(circle 500px at ${mouse.x * 100}% ${mouse.y * 100}%, rgba(0,113,227,0.04) 0%, transparent 70%)` }}
      />

      <div className="relative max-w-6xl mx-auto px-6 py-28">
        <FadeIn>
          <div className="text-center mb-14">
            <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#0071E3", letterSpacing: "0.1em" }}>The Team</p>
            <h2 className="font-bold mb-3" style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)", letterSpacing: "-0.02em", color: "#1D1D1F" }}>
              Meet the builders
            </h2>
            <p style={{ color: "#6E6E73", maxWidth: 420, margin: "0 auto", fontSize: 15, lineHeight: 1.6 }}>
              Six engineers and designers. One team, one vision — redefining compliance infrastructure for India.
            </p>
          </div>
        </FadeIn>

        {/* Asymmetric bento grid: [2col][1col][1col] / [1col][1col][2col] */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {TEAM.map((member, i) => {
            const isFeatured = FEATURED.has(i);
            const isHov = hovered === member.name;
            const isDim = hovered !== null && !isHov;
            return (
              <FadeIn key={member.name} delay={i * 70} className={isFeatured ? "col-span-2" : "col-span-1"}>
                <div
                  className="rounded-2xl p-6 flex flex-col cursor-default h-full relative overflow-hidden"
                  style={{
                    background: isHov ? "#FFFFFF" : "rgba(255,255,255,0.75)",
                    border: `1px solid ${isHov ? `${member.color}40` : "rgba(0,0,0,0.07)"}`,
                    opacity: isDim ? 0.35 : 1,
                    transition: "opacity 0.35s ease, border-color 0.2s ease, background 0.2s ease",
                  }}
                  onMouseEnter={() => setHovered(member.name)}
                  onMouseLeave={(e) => { setHovered(null); resetTilt(e); }}
                  onMouseMove={tilt}
                >
                  {/* Huge decorative initial in bg */}
                  <span
                    className="absolute select-none pointer-events-none font-black leading-none"
                    style={{
                      right: -8, bottom: -16,
                      fontSize: isFeatured ? 170 : 130,
                      color: member.color,
                      opacity: isHov ? 0.07 : 0.03,
                      transition: "opacity 0.3s ease",
                    }}
                  >
                    {member.initial}
                  </span>

                  {/* Colored top-edge accent line */}
                  <div
                    className="absolute top-0 left-6 right-6 h-px rounded-full"
                    style={{ background: `linear-gradient(90deg, transparent, ${member.color}${isHov ? "90" : "40"}, transparent)`, transition: "opacity 0.2s ease" }}
                  />

                  <div className="relative z-10 flex flex-col h-full">
                    {/* Avatar + identity */}
                    <div className={`flex gap-4 ${isFeatured ? "items-start mb-5" : "items-center mb-4"}`}>
                      <div
                        className="rounded-2xl flex items-center justify-center font-bold text-white relative overflow-hidden flex-shrink-0"
                        style={{
                          width: isFeatured ? 60 : 46,
                          height: isFeatured ? 60 : 46,
                          fontSize: isFeatured ? 20 : 16,
                          background: `linear-gradient(140deg, ${member.color} 0%, ${member.color}BB 100%)`,
                          boxShadow: isHov ? `0 8px 28px ${member.color}55` : "none",
                          transition: "box-shadow 0.3s ease",
                        }}
                      >
                        <div className="absolute inset-0" style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.28) 0%, transparent 55%)" }} />
                        <span className="relative">{member.initial}</span>
                      </div>
                      <div className="min-w-0">
                        <p className={`font-semibold truncate ${isFeatured ? "text-[15px]" : "text-[13px]"}`} style={{ color: "#1D1D1F" }}>{member.name}</p>
                        <span
                          className="inline-block mt-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap"
                          style={{ background: member.bg, color: member.color }}
                        >
                          {member.role}
                        </span>
                      </div>
                    </div>

                    {/* Featured cards get a one-liner description */}
                    {isFeatured && (
                      <p className="text-xs leading-relaxed mb-5" style={{ color: "#6E6E73", maxWidth: 320 }}>
                        {i === 0
                          ? "Leads AI pipeline design, LLM integration with Claude Haiku, the FastAPI vision service, and the full monorepo system architecture."
                          : "Owns analytics dashboards, CI/CD infrastructure, Recharts data visualisations, and production deployment pipelines."}
                      </p>
                    )}

                    {/* Skill chips */}
                    <div className="flex flex-wrap gap-1.5 mt-auto pt-2">
                      {member.skills.map(skill => (
                        <span
                          key={skill}
                          className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                          style={{
                            background: isHov ? `${member.color}10` : "rgba(0,0,0,0.04)",
                            color: isHov ? member.color : "#86868B",
                            border: `1px solid ${isHov ? `${member.color}25` : "rgba(0,0,0,0.06)"}`,
                            transition: "all 0.3s ease",
                          }}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </FadeIn>
            );
          })}
        </div>

        {/* SIH attribution */}
        <FadeIn delay={500}>
          <div className="flex justify-center mt-12">
            <div
              className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl"
              style={{ background: "rgba(0,0,0,0.04)", border: "1px solid rgba(0,0,0,0.07)" }}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#0071E3" }}>
                <span className="text-white text-[9px] font-bold">SIH</span>
              </div>
              <div>
                <p className="text-xs font-semibold" style={{ color: "#1D1D1F" }}>Smart India Hackathon 2025</p>
                <p className="text-[10px]" style={{ color: "#86868B" }}>Ministry of Consumer Affairs · Problem PS-1593</p>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

/* Label Scanner Demo ───────────────────────────────────── */
function LabelScannerDemo() {
  const [phase, setPhase] = useState<"idle" | "scanning" | "done">("idle");
  const [visibleRules, setVisibleRules] = useState(0);

  const SCAN_RULES = [
    { label: "MRP with all applicable taxes",    passed: true  },
    { label: "Net weight in SI metric units",     passed: true  },
    { label: "Manufacturer name & address",       passed: true  },
    { label: "FSSAI license number",              passed: true  },
    { label: "Date of manufacture / best before", passed: true  },
    { label: "Lot or batch identification",       passed: true  },
    { label: "Country of origin",                 passed: true  },
    { label: "Consumer helpline / care details",  passed: false },
  ];

  useEffect(() => {
    const t = setTimeout(() => setPhase("scanning"), 900);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (phase !== "scanning") return;
    let count = 0;
    const timer = setInterval(() => {
      count++;
      setVisibleRules(count);
      if (count >= SCAN_RULES.length) {
        clearInterval(timer);
        const done = setTimeout(() => setPhase("done"), 350);
        return () => clearTimeout(done);
      }
    }, 360);
    return () => clearInterval(timer);
  }, [phase]);

  return (
    <div style={{ display: "flex", borderRadius: 16, overflow: "hidden", border: "1px solid rgba(0,0,0,0.08)", boxShadow: "0 24px 80px rgba(0,0,0,0.11), 0 4px 20px rgba(0,0,0,0.05)" }}>
      {/* Left: Product Label */}
      <div style={{ flex: "0 0 42%", background: "linear-gradient(160deg, #002B6B 0%, #0952A3 60%, #0071E3 100%)", padding: "24px 20px 24px 24px" }}>
        <p style={{ fontSize: 9, letterSpacing: "0.14em", color: "rgba(255,255,255,0.4)", textTransform: "uppercase", margin: "0 0 2px" }}>Tata Consumer Products</p>
        <h3 style={{ fontSize: 26, fontWeight: 800, color: "#fff", letterSpacing: "-0.02em", lineHeight: 1.1, margin: "0 0 2px" }}>Tata Salt</h3>
        <p style={{ fontSize: 11, color: "rgba(255,255,255,0.55)", margin: "0 0 20px" }}>Vacuum Evaporated Iodised Salt</p>

        <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 8, padding: "11px 14px", marginBottom: 12, display: "flex", justifyContent: "space-between" }}>
          <div>
            <p style={{ fontSize: 9, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 2px" }}>Net Weight</p>
            <p style={{ fontSize: 20, fontWeight: 700, color: "#fff", margin: 0 }}>1 Kg</p>
          </div>
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: 9, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 2px" }}>MRP</p>
            <p style={{ fontSize: 20, fontWeight: 700, color: "#fff", margin: 0 }}>₹26</p>
            <p style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", margin: 0 }}>incl. all taxes</p>
          </div>
        </div>

        <div style={{ fontSize: 10, color: "rgba(255,255,255,0.58)", lineHeight: 1.75, marginBottom: 14 }}>
          <p style={{ margin: 0 }}><span style={{ color: "rgba(255,255,255,0.3)" }}>Mfg by</span> Tata Consumer Products Ltd</p>
          <p style={{ margin: 0 }}><span style={{ color: "rgba(255,255,255,0.3)" }}>Addr</span> Mumbai, Maharashtra — 400001</p>
          <p style={{ margin: "4px 0 0" }}><span style={{ color: "rgba(255,255,255,0.3)" }}>Best before</span> 12 months from packaging</p>
          <p style={{ margin: 0 }}><span style={{ color: "rgba(255,255,255,0.3)" }}>Batch</span> <span style={{ fontFamily: "monospace", color: "rgba(255,255,255,0.72)" }}>TCS/MH/26/11B</span></p>
          <p style={{ margin: "4px 0 0" }}><span style={{ color: "rgba(255,255,255,0.3)" }}>Country</span> India</p>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          <div style={{ background: "rgba(255,255,255,0.09)", border: "1px solid rgba(255,255,255,0.13)", borderRadius: 5, padding: "4px 8px" }}>
            <p style={{ fontSize: 8, fontWeight: 700, color: "#fff", margin: 0 }}>FSSAI</p>
            <p style={{ fontSize: 7, color: "rgba(255,255,255,0.4)", fontFamily: "monospace", margin: 0 }}>10013022002758</p>
          </div>
          <div style={{ background: "rgba(255,255,255,0.09)", border: "1px solid rgba(255,255,255,0.13)", borderRadius: 5, padding: "4px 8px" }}>
            <p style={{ fontSize: 8, fontWeight: 700, color: "#fff", margin: 0 }}>ISI Mark</p>
            <p style={{ fontSize: 7, color: "rgba(255,255,255,0.4)", margin: 0 }}>IS:7224</p>
          </div>
        </div>
      </div>

      {/* Right: AI Analysis */}
      <div style={{ flex: 1, background: "#FFFFFF", padding: 20 }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, paddingBottom: 12, borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <div style={{ width: 26, height: 26, borderRadius: 7, background: "rgba(0,113,227,0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0071E3" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#1D1D1F" }}>Legal Metrology Check</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            {phase === "scanning" && (<><div style={{ width: 5, height: 5, borderRadius: "50%", background: "#0071E3", animation: "pulse-ring 1s ease-out infinite" }} /><span style={{ fontSize: 10, color: "#0071E3", fontWeight: 500 }}>Scanning…</span></>)}
            {phase === "done" && (<><div style={{ width: 5, height: 5, borderRadius: "50%", background: "#1B9E5B" }} /><span style={{ fontSize: 10, color: "#1B9E5B", fontWeight: 500 }}>Complete · 6.8s</span></>)}
            {phase === "idle" && (<span style={{ fontSize: 10, color: "#AEAEB2" }}>Waiting…</span>)}
          </div>
        </div>

        {/* Rules */}
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {SCAN_RULES.map((rule, i) => {
            const visible = i < visibleRules;
            return (
              <div key={rule.label} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 9px", borderRadius: 8, background: visible ? (rule.passed ? "rgba(27,158,91,0.05)" : "rgba(255,59,48,0.05)") : "transparent", transition: "background 0.25s ease" }}>
                <div style={{ width: 15, height: 15, borderRadius: "50%", flexShrink: 0, background: visible ? (rule.passed ? "#1B9E5B" : "#FF3B30") : "rgba(0,0,0,0.07)", display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.2s ease" }}>
                  {visible && (
                    <svg width="7" height="7" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={3.5}>
                      {rule.passed ? <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /> : <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />}
                    </svg>
                  )}
                </div>
                <span style={{ fontSize: 12, flex: 1, lineHeight: 1.3, color: visible ? "#1D1D1F" : "#AEAEB2", transition: "color 0.2s ease" }}>{rule.label}</span>
                {visible && <span style={{ fontSize: 10, fontWeight: 600, color: rule.passed ? "#1B9E5B" : "#FF3B30", flexShrink: 0 }}>{rule.passed ? "Pass" : "Fail"}</span>}
              </div>
            );
          })}
        </div>

        {/* Summary */}
        {phase === "done" && (
          <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, background: "rgba(27,158,91,0.07)", border: "1px solid rgba(27,158,91,0.14)", display: "flex", alignItems: "center", gap: 10, animation: "slideUp 0.3s ease both" }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#1B9E5B", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            </div>
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, color: "#1D1D1F", lineHeight: 1.2, margin: 0 }}>7 / 8 rules passed</p>
              <p style={{ fontSize: 11, color: "#6E6E73", margin: "2px 0 0" }}>Missing: Consumer helpline details</p>
            </div>
            <div style={{ marginLeft: "auto", textAlign: "right" }}>
              <p style={{ fontSize: 20, fontWeight: 800, color: "#1D1D1F", lineHeight: 1, margin: 0 }}>87.5%</p>
              <p style={{ fontSize: 10, color: "#86868B", margin: "2px 0 0" }}>compliance</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* Stats counter ─────────────────────────────────────────── */
function StatsSection() {
  const { ref, inView } = useInView(0.3);
  const count1 = useCounter(1284, inView);
  const count2 = useCounter(95, inView);
  const count3 = useCounter(12, inView);

  return (
    <div ref={ref} className="grid grid-cols-3 gap-8 text-center">
      <div>
        <p className="font-bold tracking-tight" style={{ fontSize: 40, color: "#1D1D1F", lineHeight: 1 }}>{count1.toLocaleString()}+</p>
        <p className="text-sm mt-2" style={{ color: "#6E6E73" }}>Inspections Processed</p>
      </div>
      <div>
        <p className="font-bold tracking-tight" style={{ fontSize: 40, color: "#1B9E5B", lineHeight: 1 }}>{count2}%+</p>
        <p className="text-sm mt-2" style={{ color: "#6E6E73" }}>Field Extraction Accuracy</p>
      </div>
      <div>
        <p className="font-bold tracking-tight" style={{ fontSize: 40, color: "#0071E3", lineHeight: 1 }}>{count3}+</p>
        <p className="text-sm mt-2" style={{ color: "#6E6E73" }}>Legal Metrology Rules</p>
      </div>
    </div>
  );
}

/* ─── Main Page ─────────────────────────────────────────── */
export default function LandingPage() {
  const [scrollY, setScrollY] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);


  return (
    <div
      style={{
        fontFamily: "system-ui, -apple-system, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif",
        WebkitFontSmoothing: "antialiased",
        color: "#1D1D1F",
        background: "white",
      }}
    >
      {/* Global keyframes */}
      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(32px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-12px) } }
        @keyframes pulse-ring { 0% { transform: scale(1); opacity: 0.6 } 100% { transform: scale(1.6); opacity: 0 } }
        @keyframes scan-line { 0%,100% { top: 0% } 50% { top: 90% } }
        @keyframes gradient-shift { 0%,100% { background-position: 0% 50% } 50% { background-position: 100% 50% } }
        .hero-badge { animation: slideUp 0.6s ease 0.1s both }
        .hero-h1    { animation: slideUp 0.6s ease 0.2s both }
        .hero-p     { animation: slideUp 0.6s ease 0.35s both }
        .hero-cta   { animation: slideUp 0.6s ease 0.5s both }
        .hero-mockup{ animation: slideUp 0.8s ease 0.4s both }
        .float-anim { animation: float 5s ease-in-out infinite }
        .scan-line  { animation: scan-line 2.5s ease-in-out infinite }
        @keyframes orbit-rule { from { transform: rotate(0deg) translateX(108px) rotate(0deg) } to { transform: rotate(360deg) translateX(108px) rotate(-360deg) } }
        @keyframes glow-pulse { 0%,100% { opacity: 0.3; transform: scale(1) } 50% { opacity: 0.65; transform: scale(1.12) } }
      `}</style>

      {/* ── NAV ─────────────────────────────────────────── */}
      <nav
        className="fixed top-0 inset-x-0 z-50"
        style={{
          background: scrollY > 40 ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0)",
          backdropFilter: scrollY > 40 ? "blur(20px) saturate(180%)" : "none",
          borderBottom: scrollY > 40 ? "1px solid rgba(0,0,0,0.08)" : "none",
          transition: "all 0.3s ease",
        }}
      >
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "#0071E3" }}
            >
              <span className="text-white text-xs font-bold">AM</span>
            </div>
            <span className="font-semibold tracking-tight" style={{ color: "#1D1D1F" }}>ARC MINDS</span>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <a href="#demo" className="text-sm transition-colors" style={{ color: "#6E6E73" }} onMouseEnter={e => (e.currentTarget.style.color = "#1D1D1F")} onMouseLeave={e => (e.currentTarget.style.color = "#6E6E73")}>Demo</a>
            <a href="#how-it-works" className="text-sm transition-colors" style={{ color: "#6E6E73" }} onMouseEnter={e => (e.currentTarget.style.color = "#1D1D1F")} onMouseLeave={e => (e.currentTarget.style.color = "#6E6E73")}>How It Works</a>
            <a href="#technology" className="text-sm transition-colors" style={{ color: "#6E6E73" }} onMouseEnter={e => (e.currentTarget.style.color = "#1D1D1F")} onMouseLeave={e => (e.currentTarget.style.color = "#6E6E73")}>Technology</a>
            <a href="#rules" className="text-sm transition-colors" style={{ color: "#6E6E73" }} onMouseEnter={e => (e.currentTarget.style.color = "#1D1D1F")} onMouseLeave={e => (e.currentTarget.style.color = "#6E6E73")}>Rules</a>
          </div>
          <Link
            href="/login"
            className="text-sm font-semibold px-4 py-2 rounded-full text-white transition-all duration-100 active:scale-95"
            style={{ background: "#0071E3" }}
            onMouseEnter={e => (e.currentTarget.style.background = "#0077ED")}
            onMouseLeave={e => (e.currentTarget.style.background = "#0071E3")}
          >
            Sign in →
          </Link>
        </div>
      </nav>

      {/* ── HERO ─────────────────────────────────────────── */}
      <section ref={heroRef} style={{ background: "#FFFFFF", paddingTop: 100, position: "relative" }}>
        {/* Very subtle radial glow at top */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 400, background: "radial-gradient(ellipse 70% 60% at 50% 0%, rgba(0,113,227,0.04) 0%, transparent 70%)", pointerEvents: "none" }} />

        {/* Centered text block */}
        <div style={{ maxWidth: 600, margin: "0 auto", textAlign: "center", padding: "0 24px", position: "relative" }}>
          {/* Badge */}
          <div className="hero-badge" style={{ display: "inline-flex", alignItems: "center", gap: 7, marginBottom: 24, padding: "5px 14px", borderRadius: 999, background: "rgba(0,113,227,0.06)", border: "1px solid rgba(0,113,227,0.11)" }}>
            <div style={{ position: "relative", width: 7, height: 7, flexShrink: 0 }}>
              <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: "#0071E3", animation: "pulse-ring 1.5s ease-out infinite" }} />
              <div style={{ position: "relative", width: 7, height: 7, borderRadius: "50%", background: "#0071E3" }} />
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#0071E3", letterSpacing: "0.01em" }}>Smart India Hackathon 2025</span>
          </div>

          {/* H1 — tight, two lines */}
          <h1 className="hero-h1" style={{ fontSize: "clamp(2.6rem, 5vw, 4rem)", fontWeight: 700, letterSpacing: "-0.035em", lineHeight: 1.08, color: "#1D1D1F", margin: "0 0 16px" }}>
            Verify any label.<br />
            <span style={{ color: "#0071E3" }}>Instantly.</span>
          </h1>

          {/* Subtext */}
          <p className="hero-p" style={{ fontSize: 17, color: "#6E6E73", lineHeight: 1.65, maxWidth: 440, margin: "0 auto 28px" }}>
            ARC MINDS scans retail package labels against 12+ Legal Metrology Act rules — with AI precision, in under 8 seconds.
          </p>

          {/* CTAs */}
          <div className="hero-cta" style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginBottom: 20 }}>
            <Link
              href="/login"
              style={{ display: "inline-flex", alignItems: "center", gap: 7, fontWeight: 600, fontSize: 15, color: "#fff", padding: "12px 22px", borderRadius: 999, background: "#0071E3", boxShadow: "0 4px 20px rgba(0,113,227,0.28)", textDecoration: "none", transition: "background 0.1s ease" }}
              onMouseEnter={e => { e.currentTarget.style.background = "#0077ED"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "#0071E3"; }}
            >
              Start Scanning
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </Link>
            <a
              href="#demo"
              style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 500, fontSize: 15, color: "#1D1D1F", padding: "12px 20px", borderRadius: 999, background: "rgba(0,0,0,0.04)", border: "1px solid rgba(0,0,0,0.07)", textDecoration: "none", transition: "background 0.1s ease" }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(0,0,0,0.07)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(0,0,0,0.04)"; }}
            >
              ▶ See how it works
            </a>
          </div>

          {/* Trust strip */}
          <div className="hero-cta" style={{ display: "flex", alignItems: "center", gap: 20, justifyContent: "center", flexWrap: "wrap" }}>
            {["Legal Metrology Act 2011", "FSSAI Rules", "12+ Checks"].map(t => (
              <div key={t} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#1B9E5B", flexShrink: 0 }} />
                <span style={{ fontSize: 12, fontWeight: 500, color: "#86868B" }}>{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive label scanner — flows naturally below text */}
        <div style={{ maxWidth: 820, margin: "56px auto 0", padding: "0 24px", position: "relative" }}>
          <LabelScannerDemo />
          {/* Fade to stats section colour */}
          <div style={{ position: "absolute", bottom: 0, left: 24, right: 24, height: 160, background: "linear-gradient(to bottom, transparent, #F5F5F7)", pointerEvents: "none" }} />
        </div>
      </section>

      {/* ── STATS ───────────────────────────────────────── */}
      <section style={{ background: "#F5F5F7", borderTop: "1px solid rgba(0,0,0,0.06)", borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
        <div className="max-w-4xl mx-auto px-6 py-16">
          <StatsSection />
        </div>
      </section>

      {/* ── DETAIL PREVIEW ──────────────────────────────── */}
      <section className="py-28 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <FadeIn>
              <p className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: "#0071E3", letterSpacing: "0.1em" }}>
                Inspection Detail
              </p>
              <h2 className="font-bold mb-5" style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.5rem)", letterSpacing: "-0.02em", lineHeight: 1.1, color: "#1D1D1F" }}>
                Every field extracted,<br />every rule verified.
              </h2>
              <p className="mb-6 leading-relaxed" style={{ color: "#6E6E73", fontSize: 17 }}>
                Officers see exactly which fields were detected on the package image, with bounding-box overlays showing where each declaration was found. Every rule is explained in plain language.
              </p>
              <div className="space-y-3">
                {["Bounding-box field detection on uploaded image", "Per-rule pass/fail with explanation text", "Full audit timeline for every inspection", "One-click PDF report for official record"].map(item => (
                  <div key={item} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(27,158,91,0.1)" }}>
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="#1B9E5B" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-sm font-medium" style={{ color: "#1D1D1F" }}>{item}</span>
                  </div>
                ))}
              </div>
            </FadeIn>
            <FadeIn delay={150}>
              <DetailMockup />
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE DEMO ────────────────────────────── */}
      <section id="demo" style={{ background: "#F5F5F7", borderTop: "1px solid rgba(0,0,0,0.06)" }}>
        <div className="max-w-5xl mx-auto px-6 py-28">
          <FadeIn>
            <div className="text-center mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#0071E3", letterSpacing: "0.1em" }}>
                Interactive Demo
              </p>
              <h2 className="font-bold mb-3" style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)", letterSpacing: "-0.02em", color: "#1D1D1F" }}>
                Watch ARC MINDS in action
              </h2>
              <p style={{ color: "#6E6E73" }}>
                Select a product type and run a live compliance scan to see the full AI pipeline.
              </p>
            </div>
          </FadeIn>
          <FadeIn delay={100}>
            <InteractiveDemo />
          </FadeIn>
        </div>
      </section>

      {/* ── HOW IT WORKS ────────────────────────────────── */}
      <section id="how-it-works" className="py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <FadeIn>
            <div className="text-center mb-16">
              <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#0071E3", letterSpacing: "0.1em" }}>Process</p>
              <h2 className="font-bold" style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)", letterSpacing: "-0.02em", color: "#1D1D1F" }}>
                Three steps to compliance verification
              </h2>
            </div>
          </FadeIn>

          {/* Steps with connecting line */}
          <div className="relative">
            {/* Connecting line — desktop only */}
            <div
              className="hidden md:block absolute top-[52px] left-[calc(16.66%+24px)] right-[calc(16.66%+24px)] h-px pointer-events-none"
              style={{ background: "linear-gradient(90deg, rgba(0,113,227,0.2) 0%, rgba(0,113,227,0.5) 50%, rgba(0,113,227,0.2) 100%)" }}
            />

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  n: "01",
                  title: "Upload Package Image",
                  desc: "Inspector photographs the package label and uploads to ARC MINDS. Drag-and-drop or camera capture supported. JPEG, PNG, WEBP up to 20 MB.",
                  color: "#0071E3",
                  bg: "rgba(0,113,227,0.08)",
                  icon: (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
                    </svg>
                  ),
                },
                {
                  n: "02",
                  title: "AI Extracts Fields",
                  desc: "OpenCV preprocesses the image. PaddleOCR extracts text. Claude Haiku LLM maps text regions to Legal Metrology declaration fields with bounding-box coordinates.",
                  color: "#7C3AED",
                  bg: "rgba(124,58,237,0.08)",
                  icon: (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
                    </svg>
                  ),
                },
                {
                  n: "03",
                  title: "Rules Engine Verdict",
                  desc: "12 rules from Legal Metrology (Packaged Commodities) Rules 2011 are evaluated instantly. A PDF report is generated with per-rule pass/fail details.",
                  color: "#1B9E5B",
                  bg: "rgba(27,158,91,0.08)",
                  icon: (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.031.352 5.988 5.988 0 01-2.031-.352c-.483-.174-.711-.703-.589-1.202L18.75 4.971zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 01-2.031.352 5.989 5.989 0 01-2.031-.352c-.483-.174-.711-.703-.589-1.202L5.25 4.971z" />
                    </svg>
                  ),
                },
              ].map((step, i) => (
                <FadeIn key={i} delay={i * 100}>
                  <div
                    className="rounded-2xl p-7 h-full flex flex-col transition-all duration-200"
                    style={{ background: "white", border: "1px solid rgba(0,0,0,0.07)" }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLDivElement).style.transform = "translateY(-4px)";
                      (e.currentTarget as HTMLDivElement).style.boxShadow = `0 12px 32px ${step.color}22`;
                      (e.currentTarget as HTMLDivElement).style.borderColor = `${step.color}30`;
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
                      (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
                      (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(0,0,0,0.07)";
                    }}
                  >
                    {/* Icon + step number row */}
                    <div className="flex items-center justify-between mb-6">
                      <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
                        style={{ background: step.color, boxShadow: `0 6px 20px ${step.color}40` }}
                      >
                        {step.icon}
                      </div>
                      <div className="text-right">
                        <span
                          className="text-[11px] font-semibold uppercase tracking-widest block"
                          style={{ color: step.color }}
                        >
                          Step
                        </span>
                        <span
                          className="text-[32px] font-black leading-none"
                          style={{ color: step.bg.replace("0.08", "0.18") }}
                        >
                          {step.n}
                        </span>
                      </div>
                    </div>
                    {/* Text */}
                    <h3 className="text-base font-semibold mb-3" style={{ color: "#1D1D1F", letterSpacing: "-0.005em" }}>{step.title}</h3>
                    <p className="text-sm leading-relaxed flex-1" style={{ color: "#6E6E73" }}>{step.desc}</p>
                    {/* Bottom accent */}
                    <div
                      className="mt-5 h-0.5 rounded-full"
                      style={{ background: `linear-gradient(90deg, ${step.color} 0%, ${step.color}00 100%)`, width: "40%" }}
                    />
                  </div>
                </FadeIn>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── TECHNOLOGY ──────────────────────────────────── */}
      <section
        id="technology"
        style={{ background: "#F5F5F7", borderTop: "1px solid rgba(0,0,0,0.06)", borderBottom: "1px solid rgba(0,0,0,0.06)" }}
      >
        <div className="max-w-5xl mx-auto px-6 py-28">
          <FadeIn>
            <div className="text-center mb-14">
              <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#0071E3", letterSpacing: "0.1em" }}>Architecture</p>
              <h2 className="font-bold mb-3" style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)", letterSpacing: "-0.02em", color: "#1D1D1F" }}>
                System Design
              </h2>
              <p style={{ color: "#6E6E73" }}>A microservices architecture built for reliability and scale</p>
            </div>
          </FadeIn>

          <FadeIn delay={100}>
            <div className="rounded-2xl p-8 mb-10" style={{ background: "white", border: "1px solid rgba(0,0,0,0.07)" }}>
              <ArchDiagram />
            </div>
          </FadeIn>

          <div className="grid md:grid-cols-3 gap-4">
            {[
              { title: "Next.js 14", sub: "Frontend", desc: "App Router, server components, TypeScript, Tailwind CSS" },
              { title: "FastAPI + OpenCV", sub: "Vision", desc: "Python microservice — image preprocessing, PaddleOCR, field extraction" },
              { title: "PostgreSQL 16", sub: "Database", desc: "Sessions, audit logs, full compliance history with JSONB metadata" },
              { title: "Claude Haiku 4.5", sub: "AI / LLM", desc: "Anthropic's Claude for semantic field-to-declaration mapping" },
              { title: "Express 4 / Node", sub: "API", desc: "HTTP-only session auth, bcrypt, rate limiting, role-based access" },
              { title: "PDFKit", sub: "Reports", desc: "Server-side PDF generation with rule summary and field details" },
            ].map((t, i) => (
              <FadeIn key={i} delay={i * 50}>
                <div
                  className="rounded-xl p-5"
                  style={{ background: "white", border: "1px solid rgba(0,0,0,0.07)" }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-semibold text-sm" style={{ color: "#1D1D1F" }}>{t.title}</h4>
                    <span
                      className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                      style={{ background: "rgba(0,113,227,0.08)", color: "#0071E3" }}
                    >
                      {t.sub}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: "#6E6E73" }}>{t.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── RULES COVERAGE ──────────────────────────────── */}
      <section id="rules" className="py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <FadeIn>
            <div className="text-center mb-14">
              <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#0071E3", letterSpacing: "0.1em" }}>Coverage</p>
              <h2 className="font-bold mb-3" style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.4rem)", letterSpacing: "-0.02em", color: "#1D1D1F" }}>
                Rules checked automatically
              </h2>
              <p style={{ color: "#6E6E73" }}>
                Every check derived from Legal Metrology (Packaged Commodities) Rules, 2011
              </p>
            </div>
          </FadeIn>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {RULES.map((rule, i) => (
              <FadeIn key={rule.id} delay={i * 30}>
                <div
                  className="flex items-center gap-3 rounded-xl p-3.5 transition-all duration-150 cursor-default"
                  style={{
                    background: "white",
                    border: "1px solid rgba(0,0,0,0.07)",
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLDivElement).style.transform = "translateY(-2px)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = "0 4px 16px rgba(0,0,0,0.07)";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLDivElement).style.transform = "translateY(0)";
                    (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
                  }}
                >
                  <span className="text-[10px] font-mono flex-shrink-0 w-10" style={{ color: "#AEAEB2" }}>{rule.id}</span>
                  <span className="text-sm font-medium flex-1" style={{ color: "#1D1D1F" }}>{rule.field}</span>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
                    style={
                      rule.severity === "critical"
                        ? { background: "rgba(255,59,48,0.08)", color: "#FF3B30" }
                        : rule.severity === "warning"
                        ? { background: "rgba(192,126,0,0.08)", color: "#C07E00" }
                        : { background: "rgba(0,122,255,0.08)", color: "#007AFF" }
                    }
                  >
                    {rule.severity}
                  </span>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ── TEAM ────────────────────────────────────────── */}
      <TeamSection />

      {/* ── CTA ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden" style={{ background: "#EEF4FF", borderTop: "1px solid rgba(0,113,227,0.08)" }}>
        {/* Subtle blue orbs */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 60% 80% at 0% 50%, rgba(0,113,227,0.06) 0%, transparent 60%)" }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 60% 80% at 100% 50%, rgba(99,102,241,0.05) 0%, transparent 60%)" }} />

        <div className="relative max-w-6xl mx-auto px-6 py-24">
          <div className="grid lg:grid-cols-2 gap-16 items-center">

            {/* Left — orbital compliance animation */}
            <FadeIn>
              <div className="flex justify-center lg:justify-start">
                <ComplianceOrbit />
              </div>
            </FadeIn>

            {/* Right — text + stats + CTA */}
            <FadeIn delay={150}>
              {/* Badge */}
              <div
                className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-full"
                style={{ background: "rgba(0,113,227,0.07)", border: "1px solid rgba(0,113,227,0.14)" }}
              >
                <div className="relative w-2 h-2 flex-shrink-0">
                  <div className="absolute inset-0 rounded-full" style={{ background: "#0071E3", animation: "pulse-ring 1.5s ease-out infinite" }} />
                  <div className="relative w-2 h-2 rounded-full" style={{ background: "#0071E3" }} />
                </div>
                <span className="text-xs font-semibold" style={{ color: "#0071E3" }}>Government-ready compliance infrastructure</span>
              </div>

              <h2
                className="font-bold mb-4"
                style={{ fontSize: "clamp(1.8rem, 4vw, 2.8rem)", letterSpacing: "-0.025em", color: "#1D1D1F", lineHeight: 1.1 }}
              >
                Ready to modernise<br />compliance inspection?
              </h2>

              <p className="mb-8 leading-relaxed" style={{ color: "#6E6E73", fontSize: 16 }}>
                ARC MINDS is built for India&apos;s Legal Metrology enforcement infrastructure. Contact your administrator for access.
              </p>

              {/* Quick-stat grid */}
              <div className="grid grid-cols-2 gap-3 mb-8">
                {[
                  { v: "< 8s",  l: "Per scan",         c: "#0071E3" },
                  { v: "95%+", l: "Field accuracy",    c: "#1B9E5B" },
                  { v: "12+",  l: "Rules automated",   c: "#7C3AED" },
                  { v: "PAN",  l: "India coverage",    c: "#D97706" },
                ].map(s => (
                  <div
                    key={s.l}
                    className="rounded-xl px-4 py-3"
                    style={{ background: "#FFFFFF", border: "1px solid rgba(0,0,0,0.07)" }}
                  >
                    <p className="text-xl font-bold" style={{ color: s.c }}>{s.v}</p>
                    <p className="text-xs mt-0.5" style={{ color: "#86868B" }}>{s.l}</p>
                  </div>
                ))}
              </div>

              {/* CTA row */}
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 font-semibold px-6 py-3.5 rounded-full text-white transition-all duration-100 active:scale-95"
                  style={{ background: "#0071E3", boxShadow: "0 8px 24px rgba(0,113,227,0.28)" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#0077ED"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "#0071E3"; }}
                >
                  Access the Platform
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <a
                  href="#demo"
                  className="inline-flex items-center gap-2 font-semibold px-6 py-3.5 rounded-full transition-all duration-100"
                  style={{ background: "#FFFFFF", color: "#1D1D1F", border: "1px solid rgba(0,0,0,0.08)" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "rgba(0,0,0,0.04)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "#FFFFFF"; }}
                >
                  Watch Demo
                </a>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────── */}
      <footer style={{ background: "#F5F5F7", borderTop: "1px solid rgba(0,0,0,0.08)" }}>
        {/* Main footer grid */}
        <div className="max-w-6xl mx-auto px-6 pt-16 pb-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10">

            {/* Brand column */}
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "#0071E3" }}>
                  <span className="text-white text-[11px] font-bold">AM</span>
                </div>
                <span className="font-bold tracking-tight" style={{ color: "#1D1D1F", fontSize: 15 }}>ARC MINDS</span>
              </div>
              <p className="text-xs leading-relaxed mb-5" style={{ color: "#6E6E73", maxWidth: 200 }}>
                AI-powered Legal Metrology compliance verification for India&apos;s inspection officers.
              </p>
              {/* Ministry badge */}
              <div
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl"
                style={{ background: "rgba(0,0,0,0.04)", border: "1px solid rgba(0,0,0,0.07)" }}
              >
                <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="#86868B" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
                </svg>
                <span className="text-[9px] font-medium" style={{ color: "#86868B" }}>Govt. of India Initiative</span>
              </div>
            </div>

            {/* Product links */}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest mb-4" style={{ color: "#86868B" }}>Platform</p>
              <ul className="space-y-2.5">
                {[
                  { label: "Live Demo",         href: "#demo" },
                  { label: "How It Works",      href: "#how-it-works" },
                  { label: "Rules Coverage",    href: "#rules" },
                  { label: "System Design",     href: "#technology" },
                  { label: "Sign In",           href: "/login" },
                ].map(l => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      className="text-xs transition-colors duration-100"
                      style={{ color: "#6E6E73" }}
                      onMouseEnter={e => { e.currentTarget.style.color = "#1D1D1F"; }}
                      onMouseLeave={e => { e.currentTarget.style.color = "#6E6E73"; }}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Technology */}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest mb-4" style={{ color: "#86868B" }}>Technology</p>
              <ul className="space-y-2.5">
                {[
                  "Next.js 14 · App Router",
                  "FastAPI · Python 3.11",
                  "Claude Haiku 4.5 LLM",
                  "PaddleOCR · OpenCV",
                  "PostgreSQL 16",
                  "PDFKit · Recharts",
                ].map(t => (
                  <li key={t} className="flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: "rgba(0,0,0,0.2)" }} />
                    <span className="text-xs" style={{ color: "#6E6E73" }}>{t}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal / Organisation */}
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest mb-4" style={{ color: "#86868B" }}>Organisation</p>
              <ul className="space-y-2.5">
                {[
                  "SIH 2025 — Problem PS-1593",
                  "Min. Consumer Affairs",
                  "Legal Metrology Act 2011",
                  "FSSAI Compliance",
                  "BIS Standards",
                ].map(t => (
                  <li key={t} className="flex items-start gap-2">
                    <div className="w-1 h-1 rounded-full flex-shrink-0 mt-1.5" style={{ background: "rgba(0,0,0,0.2)" }} />
                    <span className="text-xs leading-relaxed" style={{ color: "#6E6E73" }}>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3"
          style={{ borderTop: "1px solid rgba(0,0,0,0.07)" }}
        >
          <p className="text-[11px]" style={{ color: "#86868B" }}>
            © 2025 ARC MINDS. Built for Smart India Hackathon.
          </p>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#1B9E5B" }} />
            <span className="text-[11px]" style={{ color: "#86868B" }}>Legal Metrology (Packaged Commodities) Rules, 2011</span>
          </div>
          <div className="flex items-center gap-4">
            {[
              { label: "Next.js", color: "#1D1D1F" },
              { label: "FastAPI", color: "#1B9E5B" },
              { label: "Claude AI", color: "#7C3AED" },
            ].map(t => (
              <span
                key={t.label}
                className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                style={{ background: `${t.color}12`, color: t.color, border: `1px solid ${t.color}25` }}
              >
                {t.label}
              </span>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
