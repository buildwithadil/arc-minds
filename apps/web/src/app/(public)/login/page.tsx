"use client";
import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.auth.login(email, password);
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-slate-900 to-indigo-950" />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-700/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-indigo-600/20 rounded-full blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-sm font-bold">AM</span>
            </div>
            <span className="text-white font-semibold text-lg tracking-tight">ARC MINDS</span>
          </div>
        </div>
        <div className="relative z-10">
          <blockquote className="text-2xl font-semibold text-white leading-snug mb-4 tracking-tight">
            &ldquo;AI-driven compliance verification for every inspector in India.&rdquo;
          </blockquote>
          <p className="text-slate-400 text-sm">Legal Metrology Compliance · Smart India Hackathon 2025</p>
        </div>
        <div className="relative z-10">
          <div className="flex flex-wrap gap-2">
            {["Next.js 14", "FastAPI", "Claude AI", "PostgreSQL"].map(t => (
              <span key={t} className="text-xs bg-white/10 text-white/70 px-2.5 py-1 rounded-full">{t}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col justify-center px-6 py-12 bg-white">
        <div className="max-w-sm w-full mx-auto">
          <div className="mb-10">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sign in to ARC MINDS</h1>
            <p className="text-slate-500 text-sm mt-2">Use your officer credentials to access the compliance platform.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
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
              <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full" size="lg">
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="text-xs text-slate-400 text-center mt-8">
            Access is restricted to authorised officers only.<br />
            Contact your administrator for account creation.
          </p>
        </div>
      </div>
    </div>
  );
}
