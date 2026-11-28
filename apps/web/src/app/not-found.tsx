import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6" style={{ fontFamily: "'Inter', sans-serif" }}>
      <div className="text-center max-w-md">
        <p className="text-8xl font-black text-slate-100 leading-none select-none">404</p>
        <h1 className="text-2xl font-bold text-slate-900 mt-4 tracking-tight">Page not found</h1>
        <p className="text-slate-500 text-sm mt-2">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div className="flex gap-3 justify-center mt-8">
          <Link
            href="/dashboard"
            className="bg-blue-700 text-white text-sm px-5 py-2.5 rounded-xl font-medium hover:bg-blue-800 transition-colors"
          >
            Go to dashboard
          </Link>
          <Link
            href="/"
            className="text-sm px-5 py-2.5 rounded-xl font-medium border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
