"use client";
import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const { officer, loading: authLoading, setOfficer } = useAuth();

  useEffect(() => {
    if (!authLoading && officer) router.replace("/dashboard");
  }, [officer, authLoading]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.auth.login(email, password);
      setOfficer(data.officer);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: "var(--color-bg)" }}>
      {/* Left — dark brand panel */}
      <div
        className="hidden lg:flex lg:w-5/12 flex-col justify-between p-12 relative overflow-hidden"
        style={{ background: "#1D1D1F" }}
      >
        {/* Subtle radial highlight */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse 60% 50% at 30% 60%, rgba(0,113,227,0.12) 0%, transparent 70%)",
          }}
        />

        {/* Top — wordmark */}
        <div className="relative z-10 flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-[9px] flex items-center justify-center"
            style={{ background: "var(--color-brand)" }}
          >
            <span className="text-white text-sm font-bold tracking-tight">AM</span>
          </div>
          <span className="text-white font-semibold text-[17px] tracking-tight">ARC MINDS</span>
        </div>

        {/* Middle — headline */}
        <div className="relative z-10">
          <p className="text-[13px] font-medium mb-6" style={{ color: "rgba(255,255,255,0.4)" }}>
            GOVERNMENT OF INDIA
          </p>
          <h2
            className="text-[32px] font-semibold leading-tight mb-4"
            style={{ color: "#F5F5F7", letterSpacing: "-0.02em" }}
          >
            AI-driven compliance verification for every inspector in India.
          </h2>
          <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "15px" }}>
            Legal Metrology Act 2011 · Smart India Hackathon 2025
          </p>
        </div>

        {/* Bottom — tech stack */}
        <div className="relative z-10 flex flex-wrap gap-2">
          {["Next.js 14", "FastAPI", "Claude AI", "PostgreSQL"].map(t => (
            <span
              key={t}
              className="text-[11px] font-medium px-3 py-1.5 rounded-[var(--radius-pill)]"
              style={{ background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.55)" }}
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 bg-white">
        <div className="w-full max-w-sm">
          {/* Mobile wordmark */}
          <div className="flex lg:hidden items-center gap-2 mb-10">
            <div
              className="w-8 h-8 rounded-[8px] flex items-center justify-center"
              style={{ background: "var(--color-brand)" }}
            >
              <span className="text-white text-xs font-bold">AM</span>
            </div>
            <span className="font-semibold text-[var(--color-text)]">ARC MINDS</span>
          </div>

          <div className="mb-8">
            <h1 className="text-title text-[var(--color-text)]">Sign in</h1>
            <p className="text-footnote mt-1.5">
              Use your government credentials to access the compliance platform.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="officer@gov.in"
              required
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />

            {error && (
              <div
                className="rounded-[var(--radius-md)] px-4 py-3 text-sm"
                style={{ background: "var(--color-danger-bg)", color: "var(--color-danger)" }}
              >
                {error}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="text-[11px] text-center mt-8" style={{ color: "var(--color-text-placeholder)" }}>
            Access is restricted to authorised officers only.<br />
            Contact your administrator for account creation.
          </p>
        </div>
      </div>
    </div>
  );
}
