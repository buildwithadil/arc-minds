import Link from "next/link";

const RULES = [
  { id: "R-01", field: "MRP", severity: "violation" },
  { id: "R-02", field: "Net Quantity", severity: "violation" },
  { id: "R-03", field: "Manufacturing Date", severity: "violation" },
  { id: "R-04", field: "Expiry Date", severity: "warning" },
  { id: "R-05", field: "Manufacturer Name", severity: "violation" },
  { id: "R-06", field: "Manufacturer Address", severity: "violation" },
  { id: "R-07", field: "Consumer Care Number", severity: "warning" },
  { id: "R-08", field: "Country of Origin", severity: "info" },
  { id: "R-09", field: "FSSAI License No.", severity: "violation" },
  { id: "R-10", field: "MRP Format", severity: "violation" },
  { id: "R-11", field: "Date Format", severity: "warning" },
  { id: "R-12", field: "Unit Standard", severity: "violation" },
];

const TEAM = [
  { name: "Adil Shaikh", role: "AI & System Architecture" },
  { name: "Azka Mehreen", role: "Frontend Development" },
  { name: "Zaara Khan", role: "UI/UX Design" },
  { name: "Arib Chishty", role: "Backend & Auth" },
  { name: "Rehan Razvi", role: "Database & API" },
  { name: "Aafras Khan", role: "Analytics & DevOps" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-700 rounded-lg flex items-center justify-center">
              <span className="text-white text-xs font-bold">AM</span>
            </div>
            <span className="font-semibold text-slate-900 tracking-tight">ARC MINDS</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#how-it-works" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">How it works</a>
            <a href="#technology" className="text-sm text-slate-600 hover:text-slate-900 transition-colors">Technology</a>
            <Link href="/login" className="bg-blue-700 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-800 transition-colors font-medium">
              Sign in
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-indigo-50 pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-100 rounded-full blur-3xl opacity-40 pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-indigo-100 rounded-full blur-3xl opacity-30 pointer-events-none" />
        <div className="max-w-5xl mx-auto relative">
          <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-full px-4 py-1.5 mb-8">
            <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse" />
            <span className="text-xs font-medium text-blue-700">Smart India Hackathon 2025</span>
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold text-slate-900 leading-[1.08] tracking-[-0.03em] mb-6 max-w-4xl">
            AI-Powered Legal Metrology<br />
            <span className="text-blue-700">Compliance for India</span>
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mb-10 leading-relaxed">
            ARC MINDS instantly verifies retail package labels against 12+ Legal Metrology rules — in seconds, not days. Built for government inspectors across India.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/login" className="bg-blue-700 text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-blue-800 transition-all duration-150 active:scale-[0.98] shadow-lg shadow-blue-700/20">
              Access Platform →
            </Link>
            <a href="#how-it-works" className="bg-white text-slate-700 px-6 py-3.5 rounded-xl font-semibold border border-slate-200 hover:bg-slate-50 transition-colors">
              See How It Works
            </a>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-slate-100">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-3 gap-8 text-center">
            {[
              { value: "< 8s", label: "Average Processing Time" },
              { value: "12+", label: "Legal Metrology Rules" },
              { value: "95%+", label: "Field Extraction Accuracy" },
            ].map(s => (
              <div key={s.label}>
                <p className="text-4xl font-bold text-slate-900 tracking-tight">{s.value}</p>
                <p className="text-sm text-slate-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div>
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-4">The Problem</p>
            <h2 className="text-3xl font-bold text-slate-900 mb-6 tracking-tight leading-tight">
              Manual inspection cannot scale to India&apos;s market size
            </h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              India has millions of retail products in circulation. The Legal Metrology (Packaged Commodities) Rules 2011 mandate specific declarations on every package — but enforcement relies on manual inspection by a limited number of officers.
            </p>
            <p className="text-slate-600 leading-relaxed">
              A single officer reviewing hundreds of packages per day will miss violations. ARC MINDS changes that — processing a package in under 8 seconds with consistent, rule-based accuracy.
            </p>
          </div>
          <div className="bg-slate-900 rounded-2xl p-8 text-white">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Legal Metrology Act, 2009</p>
            <blockquote className="text-xl font-medium leading-relaxed italic text-slate-200">
              &ldquo;No person shall manufacture, pack, sell, import, distribute, deliver, offer, expose or possess for sale any commodity in packed form unless such package is in accordance with the provisions of this Act.&rdquo;
            </blockquote>
            <p className="text-xs text-slate-500 mt-4">Section 18, Legal Metrology Act 2009</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-24 px-6 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">Process</p>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Three steps to compliance verification</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { n: "01", title: "Upload Package Image", desc: "Inspector photographs the package label and uploads it to ARC MINDS. Drag-and-drop or camera capture supported." },
              { n: "02", title: "AI Extracts Fields", desc: "OpenCV preprocesses the image. OCR extracts text. Claude Haiku LLM maps fields to Legal Metrology declarations." },
              { n: "03", title: "Rules Engine Verdict", desc: "12 rules from Legal Metrology (Packaged Commodities) Rules 2011 are evaluated. A detailed report is generated in seconds." },
            ].map((step, i) => (
              <div key={i} className="bg-white rounded-2xl p-8 shadow-sm relative">
                <p className="text-7xl font-black text-slate-100 leading-none mb-4">{step.n}</p>
                <h3 className="text-lg font-semibold text-slate-900 mb-3">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Technology */}
      <section id="technology" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">Technology</p>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">The Engine</h2>
            <p className="text-slate-600 mt-3">Every stage of the pipeline, explained</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center flex-wrap gap-3 justify-center">
            {[
              { label: "Image Upload", tech: "Multer + Express" },
              { label: "Preprocessing", tech: "OpenCV + Python" },
              { label: "OCR", tech: "PaddleOCR / Tesseract" },
              { label: "Field Extraction", tech: "Claude Haiku LLM" },
              { label: "Rules Engine", tech: "JSON Rules + TypeScript" },
              { label: "Report", tech: "PDFKit" },
            ].map((node, i, arr) => (
              <div key={i} className="flex items-center gap-3">
                <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-center min-w-[110px] shadow-sm">
                  <p className="text-xs font-semibold text-slate-900">{node.label}</p>
                  <p className="text-xs text-blue-600 mt-0.5">{node.tech}</p>
                </div>
                {i < arr.length - 1 && <span className="text-slate-300 text-lg flex-shrink-0">→</span>}
              </div>
            ))}
          </div>

          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {[
              { title: "Next.js 14", desc: "App Router, server components, TypeScript" },
              { title: "FastAPI", desc: "Python vision microservice with OpenCV" },
              { title: "PostgreSQL 16", desc: "Sessions, audit logs, full compliance history" },
            ].map(tech => (
              <div key={tech.title} className="border border-slate-200 rounded-xl p-6">
                <h4 className="font-semibold text-slate-900 mb-2">{tech.title}</h4>
                <p className="text-sm text-slate-600">{tech.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rules Coverage */}
      <section className="py-24 px-6 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">Coverage</p>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Rules checked automatically</h2>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {RULES.map(rule => (
              <div key={rule.id} className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm flex items-center gap-3">
                <span className="text-xs font-mono text-slate-400 flex-shrink-0 w-12">{rule.id}</span>
                <span className="text-sm font-medium text-slate-800 flex-1">{rule.field}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  rule.severity === "violation" ? "bg-red-50 text-red-600" :
                  rule.severity === "warning" ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"
                }`}>{rule.severity}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-widest mb-3">Team</p>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">Built by ARC MINDS</h2>
          </div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {TEAM.map(member => (
              <div key={member.name} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                  <span className="text-blue-700 font-semibold text-sm">{member.name.charAt(0)}</span>
                </div>
                <p className="font-semibold text-slate-900">{member.name}</p>
                <p className="text-sm text-slate-500 mt-0.5">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-slate-900">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4 tracking-tight">Ready to modernise compliance?</h2>
          <p className="text-slate-400 mb-8">ARC MINDS is built for India&apos;s Legal Metrology enforcement infrastructure.</p>
          <Link href="/login" className="inline-flex bg-white text-slate-900 px-8 py-4 rounded-xl font-semibold hover:bg-slate-100 transition-colors">
            Access the Platform
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-slate-100">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-700 rounded flex items-center justify-center">
              <span className="text-white text-xs font-bold">AM</span>
            </div>
            <span className="text-sm font-semibold text-slate-700">ARC MINDS</span>
          </div>
          <p className="text-xs text-slate-500">Smart India Hackathon 2025 · Legal Metrology Compliance</p>
        </div>
      </footer>
    </div>
  );
}
