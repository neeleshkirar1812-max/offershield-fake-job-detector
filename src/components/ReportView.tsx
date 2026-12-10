"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Flag,
  Globe,
  Languages,
  Mail,
  Printer,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";
import type { AnalysisResult, Severity } from "@/lib/analyzer/types";
import { EvidenceHighlighter } from "./EvidenceHighlighter";
import { getRiskStyle, RiskGauge } from "./RiskGauge";

interface CommunityMatchItem {
  id: string;
  reportedEntity: string;
  entityType: string;
  impersonatedBrand: string | null;
  feeDemanded: string | null;
  notes: string;
  reportCount: number;
}

interface ReportViewProps {
  result: AnalysisResult;
  rawText: string;
  scanId?: string | null;
  communityMatches?: CommunityMatchItem[];
  initialFeedback?: string | null;
}

const SEVERITY_BADGE: Record<Severity, string> = {
  CRITICAL:
    "border-red-500/40 bg-red-500/10 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  HIGH: "border-orange-500/40 bg-orange-500/10 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  MEDIUM:
    "border-yellow-500/40 bg-yellow-500/10 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
  LOW: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
};

export function ReportView({
  result,
  rawText,
  scanId,
  communityMatches = [],
  initialFeedback,
}: ReportViewProps) {
  const [activeFindingId, setActiveFindingId] = useState<string | null>(
    result.findings[0]?.id || null
  );
  const [adviceLang, setAdviceLang] = useState<"en" | "hi">("en");
  const [feedback, setFeedback] = useState<string | null>(initialFeedback || null);
  const [reportingOpen, setReportingOpen] = useState(false);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportEntity, setReportEntity] = useState(
    result.resolvedEmail ||
      result.entities.upiIds[0] ||
      result.resolvedDomain ||
      result.entities.phones[0] ||
      ""
  );
  const [reportType, setReportType] = useState<
    "EMAIL" | "DOMAIN" | "PHONE" | "TELEGRAM" | "UPI"
  >(
    result.resolvedEmail
      ? "EMAIL"
      : result.entities.upiIds[0]
      ? "UPI"
      : result.resolvedDomain
      ? "DOMAIN"
      : "PHONE"
  );
  const [reportNotes, setReportNotes] = useState(
    result.verdictSummary.slice(0, 240)
  );

  const riskStyle = getRiskStyle(result.riskLevel);
  const activeRecommendations =
    adviceLang === "hi" && result.recommendationsHi?.length
      ? result.recommendationsHi
      : result.recommendations;

  const handleCopyReply = async () => {
    await navigator.clipboard.writeText(result.safeReplyTemplate);
    toast.success("Verification reply copied to clipboard.");
  };

  const handleCopyWarningCard = async () => {
    const topFlags = result.findings
      .slice(0, 3)
      .map((f) => `- ${f.title}`)
      .join("\n");
    const reportUrl =
      typeof window !== "undefined" && scanId
        ? `${window.location.origin}/report/${scanId}`
        : "";
    const msg = `⚠️ *OfferShield Scam Alert*\nRisk Score: *${result.riskScore}/100 (${result.riskLevel})*\nCompany Claimed: ${result.resolvedCompany || "Unknown"}\nRecruiter Email/Domain: ${result.resolvedEmail || result.resolvedDomain || "N/A"}\n\nTop Red Flags:\n${topFlags || "- Verify carefully"}\n\nNever pay registration/deposit fees. Check cybercrime.gov.in or call 1930.${reportUrl ? `\nReport: ${reportUrl}` : ""}`;
    await navigator.clipboard.writeText(msg);
    toast.success("Shareable WhatsApp/group warning copied!");
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify({ scanId, ...result }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `offershield-report-${scanId || "scan"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFeedback = async (value: "CONFIRMED_SCAM" | "LEGITIMATE") => {
    if (!scanId) return;
    try {
      const res = await fetch(`/api/scans/${scanId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userFeedback: value }),
      });
      if (!res.ok) throw new Error();
      setFeedback(value);
      toast.success("Feedback saved to scan record.");
    } catch {
      toast.error("Could not save feedback.");
    }
  };

  const handleCommunityReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportEntity.trim()) {
      toast.error("Please enter the scammer email, domain, phone, or UPI ID.");
      return;
    }
    setReportSubmitting(true);
    try {
      const res = await fetch("/api/community-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportedEntity: reportEntity.trim(),
          entityType: reportType,
          impersonatedBrand: result.resolvedCompany || undefined,
          feeDemanded: result.entities.amounts[0] || undefined,
          notes: reportNotes.trim() || "Reported from OfferShield scanner.",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      toast.success(
        data.incremented
          ? "Confirmed existing threat in OfferShield registry (+1 report)."
          : "Added to OfferShield Threat Registry to warn other job seekers."
      );
      setReportingOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit report.");
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Top Verdict Card */}
      <div className="print-card rounded-2xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-[#111827]/95 dark:shadow-2xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <RiskGauge score={result.riskScore} level={result.riskLevel} />
            <div className="space-y-2 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                  {result.detectedInputType.replace("_", " ")}
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                  Confidence: {result.confidence}
                </span>
                {typeof result.mlProbability === "number" && (
                  <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                    NLP Model: {Math.round(result.mlProbability * 100)}% Scam Match
                  </span>
                )}
                {result.resolvedCompany && (
                  <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-300">
                    Company: {result.resolvedCompany}
                  </span>
                )}
              </div>

              <h2 className={`text-xl font-bold sm:text-2xl ${riskStyle.text}`}>
                {result.verdictHeadline}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {result.verdictSummary}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs text-slate-500 dark:text-slate-400 sm:justify-start">
                {result.resolvedEmail && (
                  <span>
                    Email:{" "}
                    <strong className="text-slate-900 dark:text-slate-200">
                      {result.resolvedEmail}
                    </strong>
                  </span>
                )}
                {result.resolvedJobTitle && (
                  <span>
                    Role:{" "}
                    <strong className="text-slate-900 dark:text-slate-200">
                      {result.resolvedJobTitle}
                    </strong>
                  </span>
                )}
                {result.resolvedSalary && (
                  <span>
                    Offered Pay:{" "}
                    <strong className="text-slate-900 dark:text-slate-200">
                      {result.resolvedSalary}
                    </strong>
                  </span>
                )}
              </div>
              {result.salaryAssessment && (
                <p
                  className={`text-xs font-medium ${
                    result.salaryAssessment.isUnrealistic
                      ? "text-orange-600 dark:text-orange-300"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Pay Math Check: {result.salaryAssessment.summary}
                </p>
              )}
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="no-print flex flex-wrap items-center justify-center gap-2 lg:flex-col lg:items-end">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyWarningCard}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share Warning
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Report
              </button>
              {scanId && (
                <Link
                  href={`/report/${scanId}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-medium text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Permalink
                </Link>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReportingOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-500/20 dark:text-red-300"
              >
                <Flag className="h-3.5 w-3.5" />
                Report Scammer Contact
              </button>

              {scanId && (
                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-800 dark:bg-slate-900/80">
                  <span className="text-slate-500 dark:text-slate-400">Accurate?</span>
                  <button
                    type="button"
                    onClick={() => handleFeedback("CONFIRMED_SCAM")}
                    title="Confirm Scam"
                    className={`rounded p-1 transition ${
                      feedback === "CONFIRMED_SCAM"
                        ? "bg-red-500/20 text-red-700 dark:text-red-300"
                        : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFeedback("LEGITIMATE")}
                    title="Mark Legitimate"
                    className={`rounded p-1 transition ${
                      feedback === "LEGITIMATE"
                        ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                        : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Community Threat Match Alert */}
        {communityMatches.length > 0 && (
          <div className="mt-5 rounded-xl border border-red-500/40 bg-red-50 p-4 dark:border-red-500/50 dark:bg-red-950/40">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-red-800 dark:text-red-200">
                  Community Registry Alert: Contact Previously Reported by Job Seekers
                </p>
                {communityMatches.map((m) => (
                  <p key={m.id} className="text-xs text-red-700 dark:text-red-200/90">
                    <span className="font-mono font-semibold">{m.reportedEntity}</span>{" "}
                    ({m.entityType}) • Reported {m.reportCount}x — {m.notes}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Inline Report Scammer Form */}
        {reportingOpen && (
          <form
            onSubmit={handleCommunityReport}
            className="no-print mt-5 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-[#0b111e] sm:grid-cols-4"
          >
            <div>
              <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Entity Type
              </label>
              <select
                value={reportType}
                onChange={(e) =>
                  setReportType(
                    e.target.value as "EMAIL" | "DOMAIN" | "PHONE" | "TELEGRAM" | "UPI"
                  )
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="EMAIL">Recruiter Email</option>
                <option value="DOMAIN">Fake Domain</option>
                <option value="UPI">UPI ID</option>
                <option value="PHONE">WhatsApp / Phone</option>
                <option value="TELEGRAM">Telegram Handle</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Scam Contact / UPI / Domain
              </label>
              <input
                type="text"
                value={reportEntity}
                onChange={(e) => setReportEntity(e.target.value)}
                placeholder="e.g. fakehr@gmail.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Short Note (What fee or trick was used?)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                >
                  {reportSubmitting ? "Saving..." : "Submit"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Category Breakdown + Domain & Email Forensics */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 7-Axis Breakdown */}
        <div className="print-card min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827] lg:col-span-7">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            7-Axis Risk Vector Breakdown
          </h3>
          <div className="space-y-3.5">
            {result.categoryScores.map((cat) => {
              const barColor =
                cat.percentage >= 70
                  ? "bg-red-500"
                  : cat.percentage >= 40
                  ? "bg-orange-500"
                  : cat.percentage > 0
                  ? "bg-yellow-500"
                  : "bg-emerald-500/40";
              return (
                <div key={cat.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {cat.label}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {cat.score}/{cat.maxScore} pts{" "}
                      {cat.findingsCount > 0 &&
                        `(${cat.findingsCount} flag${cat.findingsCount > 1 ? "s" : ""})`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{
                        width: `${Math.max(cat.percentage, cat.score > 0 ? 6 : 2)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Domain & Email Header Forensics */}
        <div className="print-card min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827] lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <Globe className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              Domain &amp; Identity Forensics
            </h3>
            <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              DNS: {result.domainIntel.lookupStatus}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-[#0b111e]">
                <p className="text-slate-500 dark:text-slate-400">Primary Domain</p>
                <p className="mt-0.5 truncate font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {result.domainIntel.domain || "None extracted"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-[#0b111e]">
                <p className="text-slate-500 dark:text-slate-400">Domain Age (RDAP)</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {result.domainIntel.domainAgeDays !== null
                    ? `${result.domainIntel.domainAgeDays} days (${result.domainIntel.domainCreatedAt})`
                    : result.domainIntel.isFreeWebmail
                    ? "Public Webmail"
                    : "Unavailable"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <StatusPill
                label="MX Mail"
                status={
                  result.domainIntel.hasMx === true
                    ? "pass"
                    : result.domainIntel.hasMx === false
                    ? "fail"
                    : "neutral"
                }
              />
              <StatusPill
                label="SPF"
                status={
                  result.domainIntel.hasSpf === true
                    ? "pass"
                    : result.domainIntel.hasSpf === false
                    ? "warn"
                    : "neutral"
                }
              />
              <StatusPill
                label="DMARC"
                status={
                  result.domainIntel.hasDmarc === true
                    ? "pass"
                    : result.domainIntel.hasDmarc === false
                    ? "warn"
                    : "neutral"
                }
              />
              {result.domainIntel.isFreeWebmail && (
                <StatusPill label="Free Webmail" status="fail" />
              )}
              {result.domainIntel.isSuspiciousTld && (
                <StatusPill label="High-Risk TLD" status="fail" />
              )}
              {result.domainIntel.officialBrandMatch?.isVerifiedOfficial && (
                <StatusPill label="Official Brand Match" status="pass" />
              )}
              {result.domainIntel.officialBrandMatch?.isLookalike && (
                <StatusPill label="Lookalike Spoof" status="fail" />
              )}
            </div>

            {result.domainIntel.notes.length > 0 && (
              <ul className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-700 dark:border-slate-800 dark:bg-[#0b111e] dark:text-slate-300">
                {result.domainIntel.notes.map((n, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500 dark:bg-sky-400" />
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            )}

            {result.unwrappedLinks && result.unwrappedLinks.length > 0 && (
              <div className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-50 p-3 dark:bg-amber-950/20">
                <p className="font-semibold text-amber-800 dark:text-amber-300">
                  Shortened Link Redirect Destinations
                </p>
                {result.unwrappedLinks.map((u) => (
                  <p
                    key={u.shortUrl}
                    className="break-all font-mono text-[11px] text-slate-700 dark:text-slate-300"
                  >
                    {u.shortUrl} → <strong>{u.finalUrl}</strong>
                  </p>
                ))}
              </div>
            )}

            {result.entities.emailHeaders && (
              <div className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0b111e]">
                <p className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                  <Mail className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  Email Header Inspection
                </p>
                {result.entities.emailHeaders.from && (
                  <p className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    From: {result.entities.emailHeaders.from}
                  </p>
                )}
                {result.entities.emailHeaders.replyTo && (
                  <p className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    Reply-To: {result.entities.emailHeaders.replyTo}{" "}
                    {result.entities.emailHeaders.replyToMismatch && (
                      <span className="font-bold text-red-600 dark:text-red-400">
                        [MISMATCH]
                      </span>
                    )}
                  </p>
                )}
                {result.entities.emailHeaders.authFailure && (
                  <p className="font-semibold text-red-600 dark:text-red-400">
                    Authentication failure (SPF/DKIM/DMARC failed)
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Evidence Highlighting + Findings */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="print-card min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827] lg:col-span-6">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Forensic Evidence Highlighting
          </h3>
          <EvidenceHighlighter
            text={rawText}
            findings={result.findings}
            activeFindingId={activeFindingId}
            onSelectFinding={setActiveFindingId}
          />
        </div>

        <div className="print-card min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827] lg:col-span-6">
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <AlertTriangle className="h-4 w-4 text-orange-500 dark:text-orange-400" />
              Detected Red Flags ({result.findings.length})
            </h3>
            {result.findings.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
                No scam patterns matched our rule library. Always double-check the official careers page before sharing personal data.
              </div>
            ) : (
              <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
                {result.findings.map((f) => {
                  const selected = activeFindingId === f.id;
                  return (
                    <div
                      key={f.id}
                      onClick={() => setActiveFindingId(f.id)}
                      className={`cursor-pointer rounded-xl border p-3.5 transition ${
                        selected
                          ? "border-sky-500 bg-sky-50/70 dark:border-sky-500/60 dark:bg-slate-800/80"
                          : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0b111e] dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-bold tracking-wider ${
                            SEVERITY_BADGE[f.severity]
                          }`}
                        >
                          {f.severity} (+{f.weight} pts)
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {f.ruleCode}
                        </span>
                      </div>
                      <h4 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                        {f.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {f.description}
                      </p>
                      {f.matchText && (
                        <p className="mt-2 rounded bg-amber-100/70 px-2.5 py-1.5 font-mono text-[11px] text-amber-900 dark:bg-slate-900 dark:text-amber-200">
                          Matched: &ldquo;{f.matchText}&rdquo;
                        </p>
                      )}
                      <p className="mt-2 text-xs text-sky-700 dark:text-sky-300">
                        <strong>What to do:</strong> {f.advice}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {result.positiveSignals.length > 0 && (
            <div>
              <h3 className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                Positive Legitimacy Signals ({result.positiveSignals.length})
              </h3>
              <div className="space-y-2">
                {result.positiveSignals.map((sig) => (
                  <div
                    key={sig.id}
                    className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-50/70 p-3 text-xs dark:border-emerald-500/25 dark:bg-emerald-500/5"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                        {sig.title}
                      </p>
                      <p className="text-slate-700 dark:text-slate-300">
                        {sig.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Extracted Entities + Recommendations (Bilingual EN/HI) + Safe Reply */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="print-card min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827] lg:col-span-5">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Extracted Indicators &amp; Entities
          </h3>
          <EntityGroup label="Emails" items={result.entities.emails} />
          <EntityGroup label="UPI / Payment IDs" items={result.entities.upiIds} danger />
          <EntityGroup label="Payment Methods" items={result.entities.paymentRails} danger />
          <EntityGroup label="Amounts / Salaries" items={result.entities.amounts} />
          <EntityGroup label="Phone Numbers" items={result.entities.phones} />
          <EntityGroup label="Messaging Handles" items={result.entities.messagingHandles} danger />
          <EntityGroup label="URLs" items={result.entities.urls} />
        </div>

        <div className="print-card min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827] lg:col-span-7">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                {adviceLang === "hi"
                  ? "Ab Mujhe Kya Karna Chahiye?"
                  : "Recommended Safety Actions"}
              </h3>
              <div className="no-print inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setAdviceLang("en")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                    adviceLang === "en"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-sky-500 dark:text-slate-950"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Languages className="h-3 w-3" />
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setAdviceLang("hi")}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    adviceLang === "hi"
                      ? "bg-white text-slate-900 shadow-sm dark:bg-sky-500 dark:text-slate-950"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  हिंदी / Hinglish
                </button>
              </div>
            </div>
            <ul className="space-y-2">
              {activeRecommendations.map((rec, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0b111e] dark:text-slate-200"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-[11px] font-bold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                    {i + 1}
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>

            <div className="no-print mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0b111e]">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Official Verification &amp; Cybercrime Action Portals
              </p>
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-red-700 hover:bg-red-500/20 dark:text-red-300"
                >
                  <ExternalLink className="h-3 w-3" />
                  Report Cybercrime (1930)
                </a>
                <a
                  href="https://sancharsaathi.gov.in/sfc/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
                >
                  <ExternalLink className="h-3 w-3" />
                  Chakshu WhatsApp/SMS Report
                </a>
                <a
                  href="https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1.5 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
                >
                  <ExternalLink className="h-3 w-3" />
                  Verify CIN on MCA Portal
                </a>
                {result.resolvedCompany && (
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(
                      `${result.resolvedCompany} official careers portal recruitment fraud alert`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Search {result.resolvedCompany} Official Careers
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="no-print">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Copyable Verification / Safe Refusal Reply
              </h3>
              <button
                type="button"
                onClick={handleCopyReply}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Copy className="h-3 w-3" />
                Copy
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0b111e] dark:text-slate-300">
              {result.safeReplyTemplate}
            </pre>
          </div>

          {result.aiAudit && (
            <div className="space-y-2 rounded-xl border border-indigo-500/40 bg-indigo-50 p-4 dark:bg-indigo-950/25">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <Sparkles className="h-4 w-4" />
                AI Second Opinion ({result.aiAudit.provider} • {result.aiAudit.model})
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {result.aiAudit.verdict}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                {result.aiAudit.summary}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function StatusPill({
  label,
  status,
}: {
  label: string;
  status: "pass" | "warn" | "fail" | "neutral";
}) {
  const styles = {
    pass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    warn: "border-yellow-500/40 bg-yellow-500/10 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300",
    fail: "border-red-500/40 bg-red-500/10 text-red-700 dark:bg-red-500/15 dark:text-red-300",
    neutral:
      "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400",
  }[status];

  return (
    <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${styles}`}>
      {label}:{" "}
      {status === "pass"
        ? "OK"
        : status === "fail"
        ? "Alert"
        : status === "warn"
        ? "Missing"
        : "N/A"}
    </span>
  );
}

function EntityGroup({
  label,
  items,
  danger,
}: {
  label: string;
  items: string[];
  danger?: boolean;
}) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-400">
        {label}
      </p>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400 dark:text-slate-600">None detected</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <span
              key={item}
              className={`max-w-full break-all rounded-md border px-2 py-0.5 font-mono text-[11px] ${
                danger
                  ? "border-red-500/35 bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-200"
                  : "border-slate-200 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
              }`}
            >
              {item}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
