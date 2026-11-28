"use client";
import { useCallback, useState, DragEvent, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";

const CATEGORIES = [
  "Food & Beverages", "Personal Care", "Household Products",
  "Electronics", "Textiles", "Pharmaceuticals", "Others",
];

export default function UploadPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState("");
  const [barcode, setBarcode] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const accept = (f: File) => {
    if (!f.type.startsWith("image/")) { addToast("Only image files are supported", "error"); return; }
    if (f.size > 20 * 1024 * 1024) { addToast("Image must be under 20 MB", "error"); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const onFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) accept(e.target.files[0]);
  };

  const onDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files[0]) accept(e.dataTransfer.files[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = async () => {
    if (!file) { addToast("Please select a package image", "error"); return; }
    setLoading(true);
    try {
      const form = new FormData();
      form.append("image", file);
      if (productName) form.append("productName", productName);
      if (category) form.append("category", category);
      if (barcode) form.append("barcode", barcode);
      if (notes) form.append("notes", notes);

      const { id } = await api.inspections.create(form);
      addToast("Inspection submitted — processing now", "success");
      router.push(`/inspections/${id}`);
    } catch (err) {
      addToast(err instanceof ApiError ? err.message : "Upload failed", "error");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">New Inspection</h1>
        <p className="text-slate-500 text-sm mt-1">Upload a package image to run Legal Metrology compliance checks</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Drop zone */}
        <div className="flex flex-col gap-4">
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={[
              "relative rounded-2xl border-2 border-dashed transition-all duration-150 cursor-pointer",
              "flex flex-col items-center justify-center text-center",
              preview ? "h-80 border-transparent" : "h-80",
              dragging
                ? "border-blue-500 bg-blue-50"
                : preview
                ? "border-transparent"
                : "border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40",
            ].join(" ")}
            onClick={() => document.getElementById("file-input")?.click()}
          >
            {preview ? (
              <img src={preview} alt="Package preview" className="w-full h-full object-contain rounded-xl" />
            ) : (
              <div className="p-8">
                <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-7 h-7 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 16.5V19a2 2 0 002 2h14a2 2 0 002-2v-2.5M16 10l-4-4m0 0L8 10m4-4v12" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-slate-700">Drop package image here</p>
                <p className="text-xs text-slate-400 mt-1">or click to browse — JPG, PNG, WEBP up to 20 MB</p>
              </div>
            )}
            <input id="file-input" type="file" accept="image/*" className="hidden" onChange={onFileInput} />
          </div>

          {preview && (
            <div className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-700 truncate">{file?.name}</p>
                <p className="text-xs text-slate-400">{file ? (file.size / 1024).toFixed(0) + " KB" : ""}</p>
              </div>
              <button
                onClick={e => { e.stopPropagation(); setFile(null); setPreview(null); }}
                className="text-xs text-red-500 hover:text-red-700 font-medium ml-4 flex-shrink-0"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {/* Metadata form */}
        <Card className="flex flex-col gap-5">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 mb-1">Package Details</h3>
            <p className="text-xs text-slate-400">Optional — adds context to your inspection record</p>
          </div>

          <Input
            label="Product Name"
            placeholder="e.g. Tata Salt — Fine, 1 kg"
            value={productName}
            onChange={e => setProductName(e.target.value)}
          />

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Category</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
            >
              <option value="">Select category…</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <Input
            label="Barcode / SKU"
            placeholder="e.g. 8901058000157"
            value={barcode}
            onChange={e => setBarcode(e.target.value)}
          />

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Notes</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder="Inspector notes or observations…"
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 bg-white resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
            />
          </div>

          <div className="mt-auto pt-2 border-t border-slate-100">
            <Button
              onClick={onSubmit}
              loading={loading}
              className="w-full"
              size="lg"
              disabled={!file}
            >
              {loading ? "Processing…" : "Run Compliance Check"}
            </Button>
            <p className="text-xs text-slate-400 text-center mt-3">
              AI analysis typically completes in under 10 seconds
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
