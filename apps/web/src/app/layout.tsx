import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ARC MINDS — Legal Metrology Compliance",
  description: "Automated compliance checking for retail packages",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">AM</span>
          </div>
          <span className="font-semibold text-gray-900">ARC MINDS</span>
          <span className="text-gray-400 text-sm">Legal Metrology Compliance Checker</span>
        </header>
        <main className="max-w-5xl mx-auto px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
