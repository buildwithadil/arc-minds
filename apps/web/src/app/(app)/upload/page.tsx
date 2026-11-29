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
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState("");
  const [barcode, setBarcode] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const accept = (f: File) => {
    if (!f.type.startsWith("image/")) { toast("Only image files are supported", "error"); return; }
    if (f.size > 20 * 1024 * 1024) { toast("Image must be under 20 MB", "error"); return; }
    setPreview(prev => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(f); });
    setFile(f);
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
    if (!file) { toast("Please select a package image", "error"); return; }
    setLoading(true);
    try {
      const form = new FormData();
      form.append("image", file);
      if (productName) form.append("product_name", productName);
      if (category) form.append("product_category", category);
      if (barcode) form.append("barcode", barcode);
      if (notes) form.append("notes", notes);
      const res = await api.inspections.upload(form);
      toast("Inspection submitted — processing now", "success");
      router.push(`/inspections/${res.inspectionId}`);
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Upload failed", "error");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-title text-[var(--color-text)]">New Inspection</h1>
        <p className="text-footnote mt-1">Upload a package image to run Legal Metrology compliance checks</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Drop zone */}
        <div className="flex flex-col gap-3">
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => document.getElementById("file-input")?.click()}
            className="relative h-80 rounded-[var(--radius-xl)] overflow-hidden cursor-pointer transition-all duration-[var(--dur-fast)]"
            style={{
              border: dragging
                ? `1.5px dashed var(--color-brand)`
                : preview
                ? "1.5px solid var(--color-border)"
                : "1.5px dashed var(--color-separator-strong)",
              background: dragging
                ? "var(--color-brand-tint)"
                : preview
                ? "transparent"
                : "var(--color-fill)",
            }}
          >
            {preview ? (
              <img src={preview} alt="Package preview" className="w-full h-full object-contain" />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6">
                <div
                  className="w-12 h-12 rounded-[var(--radius-lg)] flex items-center justify-center"
                  style={{ background: "var(--color-brand-tint)" }}
                >
                  <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="var(--color-brand)" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5V19a2 2 0 002 2h14a2 2 0 002-2v-2.5M16 10l-4-4m0 0L8 10m4-4v12" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-[13px] font-medium text-[var(--color-text)]">Drop package image here</p>
                  <p className="text-footnote mt-0.5">or click to browse — JPG, PNG, WEBP up to 20 MB</p>
                </div>
              </div>
            )}
            <input id="file-input" type="file" accept="image/*" className="hidden" onChange={onFileInput} />
          </div>

          {preview && (
            <div
              className="flex items-center justify-between px-4 py-2.5 rounded-[var(--radius-md)]"
              style={{ background: "var(--color-fill)", border: "1px solid var(--color-border)" }}
            >
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[var(--color-text)] truncate">{file?.name}</p>
                <p className="text-footnote">{file ? (file.size / 1024).toFixed(0) + " KB" : ""}</p>
              </div>
              <button
                onClick={e => {
                  e.stopPropagation();
                  setFile(null);
                  setPreview(p => { if (p) URL.revokeObjectURL(p); return null; });
                }}
                className="text-xs font-medium text-[var(--color-danger)] hover:opacity-70 transition-opacity ml-4 flex-shrink-0"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {/* Metadata */}
        <Card className="flex flex-col gap-4">
          <div>
            <h3 className="text-headline">Package Details</h3>
            <p className="text-footnote mt-0.5">Optional — adds context to your inspection record</p>
          </div>

          <Input
            label="Product Name"
            placeholder="e.g. Tata Salt — Fine, 1 kg"
            value={productName}
            onChange={e => setProductName(e.target.value)}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--color-text-secondary)]">Category</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="h-11 px-3 text-sm rounded-[var(--radius-md)] outline-none transition-all duration-[var(--dur-fast)]"
              style={{
                background: "var(--color-fill)",
                border: "1px solid var(--color-border)",
                color: "var(--color-text)",
              }}
              onFocus={e => { e.target.style.background = "var(--color-surface)"; e.target.style.borderColor = "var(--color-border-focus)"; }}
              onBlur={e => { e.target.style.background = "var(--color-fill)"; e.target.style.borderColor = "var(--color-border)"; }}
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

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--color-text-secondary)]">Notes</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder="Inspector notes or observations…"
              className="px-3 py-2.5 text-sm rounded-[var(--radius-md)] resize-none outline-none transition-all duration-[var(--dur-fast)]"
              style={{
                background: "var(--color-fill)",
                border: "1px solid var(--color-border)",
                color: "var(--color-text)",
              }}
              onFocus={e => { e.target.style.background = "var(--color-surface)"; e.target.style.borderColor = "var(--color-border-focus)"; }}
              onBlur={e => { e.target.style.background = "var(--color-fill)"; e.target.style.borderColor = "var(--color-border)"; }}
            />
          </div>

          <div className="mt-auto pt-3" style={{ borderTop: "1px solid var(--color-separator)" }}>
            <Button onClick={onSubmit} loading={loading} className="w-full" size="lg" disabled={!file}>
              {loading ? "Processing…" : "Run Compliance Check"}
            </Button>
            <p className="text-[11px] text-center mt-2.5" style={{ color: "var(--color-text-placeholder)" }}>
              AI analysis typically completes in under 10 seconds
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
