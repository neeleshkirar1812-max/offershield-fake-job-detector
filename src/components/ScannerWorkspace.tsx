"use client";

import { useRef, useState } from "react";
import {
  FileText,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  Mail,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  Sparkles,
  Upload,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import type { AnalysisResult, InputType } from "@/lib/analyzer/types";
import { SAMPLE_CASES } from "@/lib/samples";
import { ReportView } from "./ReportView";

const MODE_TABS: Array<{
  value: InputType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: "AUTO", label: "Auto-Detect", icon: Sparkles },
  { value: "OFFER_LETTER", label: "Offer Letter", icon: FileText },
  { value: "EMAIL", label: "Email / Headers", icon: Mail },
  { value: "JOB_POST", label: "Job Post", icon: Globe },
  { value: "RECRUITER_PROFILE", label: "Recruiter Chat / Bio", icon: UserCheck },
];

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "bmp"]);

export function ScannerWorkspace() {
  const [inputType, setInputType] = useState<InputType>("AUTO");
  const [text, setText] = useState("");
  const [claimedCompany, setClaimedCompany] = useState("");
  const [recruiterEmail, setRecruiterEmail] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [offeredSalary, setOfferedSalary] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [showUrlImport, setShowUrlImport] = useState(false);

  const [performLiveLookups, setPerformLiveLookups] = useState(true);
  const [performAiAudit, setPerformAiAudit] = useState(false);
  const [saveToHistory, setSaveToHistory] = useState(true);

  const [extracting, setExtracting] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const [scanId, setScanId] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [communityMatches, setCommunityMatches] = useState<
    Array<{
      id: string;
      reportedEntity: string;
      entityType: string;
      impersonatedBrand: string | null;
      feeDemanded: string | null;
      notes: string;
      reportCount: number;
    }>
  >([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);

  const loadSample = (sampleId: string) => {
    const sample = SAMPLE_CASES.find((s) => s.id === sampleId);
    if (!sample) return;
    setActiveSampleId(sampleId);
    setInputType(sample.inputType);
    setText(sample.text);
    setClaimedCompany(sample.claimedCompany || "");
    setRecruiterEmail(sample.recruiterEmail || "");
    setJobTitle(sample.jobTitle || "");
    setOfferedSalary(sample.offeredSalary || "");
    setFileName("");
    setSourceUrl("");
    toast.info(`Loaded sample: ${sample.label}`);
  };

  const handleReset = () => {
    setActiveSampleId(null);
    setInputType("AUTO");
    setText("");
    setClaimedCompany("");
    setRecruiterEmail("");
    setJobTitle("");
    setOfferedSalary("");
    setSourceUrl("");
    setFileName("");
    setUrlInput("");
    setOcrProgress(null);
    setResult(null);
    setScanId(null);
    setCommunityMatches([]);
  };

  const runImageOcr = async (file: File) => {
    setExtracting(true);
    setOcrProgress(0);
    setOcrStatus(`Extracting screenshot text from ${file.name} (Tesseract OCR)...`);
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        logger: (m: { status?: string; progress?: number }) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setOcrProgress(Math.round(m.progress * 100));
          }
        },
      });
      try {
        const {
          data: { text: ocrText },
        } = await worker.recognize(file);
        const cleaned = (ocrText || "").trim();
        if (cleaned.length < 15) {
          throw new Error(
            "OCR could not read clear text from this image. Try a sharper screenshot or paste the text directly."
          );
        }
        setText(cleaned);
        setFileName(file.name);
        setInputType("OFFER_LETTER");
        toast.success(
          `OCR extracted ${cleaned.length.toLocaleString()} characters from ${file.name}`
        );
      } finally {
        await worker.terminate();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image OCR failed.");
    } finally {
      setExtracting(false);
      setOcrProgress(null);
      setOcrStatus(null);
    }
  };

  const runScannedPdfOcr = async (file: File) => {
    setExtracting(true);
    setOcrProgress(0);
    setOcrStatus("Scanned PDF detected — rendering pages for browser OCR...");
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const buffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
      const doc = await loadingTask.promise;
      const pagesToScan = Math.min(doc.numPages, 3);

      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1);
      const chunks: string[] = [];

      try {
        for (let p = 1; p <= pagesToScan; p++) {
          setOcrStatus(`Running OCR on scanned PDF page ${p}/${pagesToScan}...`);
          setOcrProgress(Math.round(((p - 1) / pagesToScan) * 100));
          const page = await doc.getPage(p);
          const viewport = page.getViewport({ scale: 2.0 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;

          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/png")
          );
          if (!blob) continue;

          const {
            data: { text: pageText },
          } = await worker.recognize(blob);
          if (pageText?.trim()) {
            chunks.push(pageText.trim());
          }
          setOcrProgress(Math.round((p / pagesToScan) * 100));
        }
      } finally {
        await worker.terminate();
        await loadingTask.destroy();
      }

      const combined = chunks.join("\n\n").trim();
      if (combined.length < 15) {
        throw new Error(
          "Could not extract clear text from this scanned PDF. Try a clearer image screenshot or copy-paste the offer text."
        );
      }

      setText(combined);
      setFileName(file.name);
      setInputType("OFFER_LETTER");
      toast.success(
        `Scanned PDF OCR extracted ${combined.length.toLocaleString()} characters (${pagesToScan} page${pagesToScan > 1 ? "s" : ""})`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Scanned PDF OCR failed."
      );
    } finally {
      setExtracting(false);
      setOcrProgress(null);
      setOcrStatus(null);
    }
  };

  const handleFileUpload = async (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (IMAGE_EXTS.has(ext) || file.type.startsWith("image/")) {
      await runImageOcr(file);
      return;
    }

    setExtracting(true);
    let fallbackToScannedPdfOcr = false;
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/extract", { method: "POST", body: formData });
      const data = await res.json();
      if (res.status === 422 && data.isScannedPdf) {
        fallbackToScannedPdfOcr = true;
      } else if (!res.ok) {
        throw new Error(data.error || "Could not extract file.");
      } else {
        setText(data.text);
        setFileName(data.fileName || file.name);
        if (data.suggestedInputType) setInputType(data.suggestedInputType);
        toast.success(
          `Extracted ${data.charCount.toLocaleString()} characters from ${file.name}`
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "File extraction failed.");
    } finally {
      setExtracting(false);
    }

    if (fallbackToScannedPdfOcr) {
      await runScannedPdfOcr(file);
    }
  };

  const handleUrlImport = async () => {
    if (!urlInput.trim()) return;
    setExtracting(true);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch URL.");
      setText(data.text);
      setSourceUrl(data.sourceUrl || urlInput.trim());
      setInputType("JOB_POST");
      setShowUrlImport(false);
      toast.success("Imported job posting content.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to fetch URL.");
    } finally {
      setExtracting(false);
    }
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 20) {
      toast.error(
        "Please paste at least 20 characters or upload a document/screenshot to analyze."
      );
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          inputType,
          claimedCompany: claimedCompany || undefined,
          recruiterEmail: recruiterEmail || undefined,
          jobTitle: jobTitle || undefined,
          offeredSalary: offeredSalary || undefined,
          sourceUrl: sourceUrl || undefined,
          fileName: fileName || undefined,
          performLiveLookups,
          performAiAudit,
          saveToHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed.");

      setResult(data.result);
      setScanId(data.scanId);
      setCommunityMatches(data.communityMatches || []);
      if (performAiAudit && !data.aiConfigured) {
        toast.info(
          "AI Second Opinion skipped because GEMINI_API_KEY is not configured on this server; full forensic & ML analysis completed."
        );
      } else {
        toast.success(
          `Scan complete: Risk Score ${data.result.riskScore}/100 (${data.result.riskLevel})`
        );
      }

      setTimeout(() => {
        reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="no-print relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-slate-50 to-sky-50/70 p-6 shadow-lg dark:border-slate-800/90 dark:from-[#111827] dark:via-[#0f172a] dark:to-[#0b111e] dark:shadow-[0_0_50px_-15px_rgba(14,165,233,0.22)] sm:p-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-500/60 to-transparent" />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              Built for Freshers &amp; Job Seekers • EN + Hinglish
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Detect Fake Job Offers Before You Pay a Rupee
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Paste any job posting, recruiter email (with headers), WhatsApp/Telegram pitch, or upload an offer letter (PDF / DOCX / EML / Screenshot PNG-JPG). OfferShield inspects registration-fee traps, spoofed domains, salary anomalies, redirect links, and live DNS/RDAP age.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center sm:shrink-0">
            <div className="rounded-xl border border-sky-200 bg-white/90 px-4 py-3 shadow-sm dark:border-sky-500/20 dark:bg-[#090d16]/85">
              <p className="text-lg font-extrabold text-sky-600 dark:text-sky-400">7-Axis</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">NLP + Rules</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-white/90 px-4 py-3 shadow-sm dark:border-emerald-500/20 dark:bg-[#090d16]/85">
              <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">OCR</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">PDF &amp; Images</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-white/90 px-4 py-3 shadow-sm dark:border-amber-500/20 dark:bg-[#090d16]/85">
              <p className="text-lg font-extrabold text-amber-600 dark:text-amber-400">Live</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">DNS &amp; RDAP</p>
            </div>
          </div>
        </div>

        {/* One-Click Demo Samples */}
        <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800/80">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Try Realistic Sample Cases (Click to Load):
          </p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_CASES.map((s) => {
              const isSelected = activeSampleId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => loadSample(s.id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? "border-sky-500 bg-sky-50 text-sky-900 ring-1 ring-sky-500/40 dark:border-sky-400 dark:bg-sky-500/15 dark:text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-sky-400 hover:bg-sky-50/40 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-sky-500/50 dark:hover:bg-slate-800"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      s.expectedRisk === "LOW" ? "bg-emerald-500 dark:bg-emerald-400" : "bg-red-500 dark:bg-red-400"
                    }`}
                  />
                  <span>{s.label}</span>
                  <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400 sm:inline">
                    {s.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Analyzer Form */}
      <form
        onSubmit={handleAnalyze}
        className="no-print space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-md dark:border-slate-800 dark:bg-[#111827] dark:shadow-xl sm:p-6"
      >
        {/* Top Mode Tabs + Upload/URL Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {MODE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = inputType === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setInputType(tab.value)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-sky-600 text-white shadow-sm dark:bg-sky-500 dark:text-slate-950"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0b111e] dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.eml,.txt,.md,.png,.jpg,.jpeg,.webp,.bmp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={extracting}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {extracting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              )}
              <span>
                {ocrProgress !== null
                  ? `Running OCR (${ocrProgress}%)`
                  : "Upload PDF / DOCX / EML / Image"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowUrlImport((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Link2 className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              Import Job URL
            </button>
            {text && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* OCR Progress Bar */}
        {ocrProgress !== null && (
          <div className="space-y-1.5 rounded-xl border border-sky-500/30 bg-sky-50 p-3 dark:bg-sky-950/20">
            <div className="flex items-center justify-between text-xs font-medium text-sky-700 dark:text-sky-300">
              <span className="inline-flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" />
                {ocrStatus || "Extracting offer letter / screenshot text in browser (Tesseract OCR)..."}
              </span>
              <span className="font-mono">{ocrProgress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-sky-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-600 transition-all dark:bg-sky-400"
                style={{ width: `${ocrProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Optional URL Importer */}
        {showUrlImport && (
          <div className="flex flex-col gap-2 rounded-xl border border-sky-500/30 bg-sky-50 p-3 dark:bg-sky-950/20 sm:flex-row">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/careers/software-engineer"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-500"
            />
            <button
              type="button"
              disabled={extracting}
              onClick={handleUrlImport}
              className="shrink-0 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {extracting ? "Fetching..." : "Fetch & Extract"}
            </button>
          </div>
        )}

        {/* Textarea Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) handleFileUpload(file);
          }}
        >
          <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Paste Offer Letter, Email (with Headers), Job Post, or Drop `.pdf`/`.docx`/`.eml`/`.png`/`.jpg`
            </span>
            <span className="font-mono">
              {fileName ? `File: ${fileName} • ` : ""}
              {text.length.toLocaleString()} chars
            </span>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            placeholder={`Paste the suspicious job post, offer letter, or email here...\n\nSupports English & Hinglish (e.g. "Pay ₹2,450 refundable registration fee via UPI", "Fees jama karo bina interview direct joining")`}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700/80 dark:bg-[#0b111e] dark:text-slate-100 dark:placeholder:text-slate-500 sm:text-sm"
          />
        </div>

        {/* Optional Structured Fields */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Claimed Company (Optional)
            </label>
            <input
              type="text"
              value={claimedCompany}
              onChange={(e) => setClaimedCompany(e.target.value)}
              placeholder="e.g. TCS, Infosys, Amazon"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Recruiter Email (Optional)
            </label>
            <input
              type="text"
              value={recruiterEmail}
              onChange={(e) => setRecruiterEmail(e.target.value)}
              placeholder="e.g. hr.tcs@gmail.com"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Job Role (Optional)
            </label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Graduate Trainee / Data Entry"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Offered Pay (Optional)
            </label>
            <input
              type="text"
              value={offeredSalary}
              onChange={(e) => setOfferedSalary(e.target.value)}
              placeholder="e.g. ₹6.5 LPA / ₹5,000 per day"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-600"
            />
          </div>
        </div>

        {/* Footer Toggles + Submit */}
        <div className="flex flex-col gap-4 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={performLiveLookups}
                onChange={(e) => setPerformLiveLookups(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 bg-white accent-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:accent-sky-500"
              />
              <span>Live DNS, RDAP Age &amp; Short-URL Unwrapping</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={saveToHistory}
                onChange={(e) => setSaveToHistory(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 bg-white accent-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:accent-sky-500"
              />
              <span>Save to Scan History</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={performAiAudit}
                onChange={(e) => setPerformAiAudit(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 bg-white accent-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:accent-indigo-500"
              />
              <span>AI Second Opinion (Gemini if configured)</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={analyzing || text.trim().length < 20}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 dark:from-sky-500 dark:to-indigo-500"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running Forensic Analysis...
              </>
            ) : (
              <>
                <ScanSearch className="h-4 w-4" />
                Analyze for Scam Patterns
              </>
            )}
          </button>
        </div>
      </form>

      {/* Results View */}
      {result && (
        <div ref={reportRef}>
          <ReportView
            result={result}
            rawText={text}
            scanId={scanId}
            communityMatches={communityMatches}
          />
        </div>
      )}
    </div>
  );
}
