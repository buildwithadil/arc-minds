import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-6">
      <h1 className="text-3xl font-bold text-gray-900">
        Legal Metrology Compliance Checker
      </h1>
      <p className="text-gray-500 max-w-md">
        Upload a retail package image to get an automated compliance report
        against the Legal Metrology (Packaged Commodities) Rules, 2011.
      </p>
      <div className="flex gap-4">
        <Link
          href="/upload"
          className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Upload Package Image
        </Link>
        <Link
          href="/inspections"
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
        >
          View Inspection Queue
        </Link>
      </div>
    </div>
  );
}
