import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ReportView } from "@/components/ReportView";
import { classifyJobTextProbability } from "@/lib/analyzer/ml-classifier";
import { assessSalaryRealism } from "@/lib/analyzer/salary";
import type {
  AiAuditResult,
  AnalysisResult,
  CategoryScore,
  DetectedInputType,
  DomainIntel,
  ExtractedEntities,
  Finding,
  PositiveSignal,
  RiskLevel,
} from "@/lib/analyzer/types";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scan = await prisma.jobScan.findUnique({ where: { id } });

  if (!scan) {
    notFound();
  }

  const categoryScores = JSON.parse(scan.categoryScores) as CategoryScore[];
  const findings = JSON.parse(scan.findings) as Finding[];
  const positiveSignals = JSON.parse(scan.positiveSignals) as PositiveSignal[];
  const entities = JSON.parse(scan.entities) as ExtractedEntities;
  const domainIntel = JSON.parse(scan.domainIntel) as DomainIntel;
  const recommendations = JSON.parse(scan.recommendations) as string[];
  const aiAudit = scan.aiAudit ? (JSON.parse(scan.aiAudit) as AiAuditResult) : null;

  const riskLevel = scan.riskLevel as RiskLevel;
  const detectedInputType = scan.inputType as DetectedInputType;

  const recommendationsHi =
    riskLevel === "CRITICAL" || riskLevel === "HIGH"
      ? [
          "RUK JAYEIN — EK BHI RUPAYA MAT DEIN: Asli companies registration, laptop deposit ya joining ke liye kabhi paise nahi leti.",
          `Company ke official careers portal par jaakar khud verify karein (${scan.claimedCompany || "Employer"}).`,
          "Agar paise ya ID share kar chuke hain toh turant Cybercrime Helpline 1930 par call karein aur cybercrime.gov.in par report karein.",
        ]
      : [
          "Koi bada scam sanket nahi mila, lekin sender email ka domain company ki official site se milakar verify karein.",
        ];

  const result: AnalysisResult = {
    riskScore: scan.riskScore,
    riskLevel,
    confidence: scan.rawText.length >= 250 || findings.length >= 2 ? "HIGH" : "MEDIUM",
    detectedInputType,
    verdictHeadline:
      riskLevel === "CRITICAL"
        ? "Critical Scam Risk — Do Not Pay or Share IDs"
        : riskLevel === "HIGH"
        ? "High Scam Risk — Multiple Fraud Patterns Detected"
        : riskLevel === "MODERATE"
        ? "Moderate Caution — Independent Verification Needed"
        : "Low Risk — No Major Scam Signals Detected",
    verdictSummary: scan.verdictSummary,
    suggestedTitle: scan.title,
    resolvedCompany: scan.claimedCompany,
    resolvedEmail: scan.recruiterEmail,
    resolvedDomain: scan.recruiterDomain,
    resolvedJobTitle: scan.jobTitle,
    resolvedSalary: scan.offeredSalary,
    mlProbability: classifyJobTextProbability(scan.rawText),
    salaryAssessment: assessSalaryRealism(scan.rawText, scan.offeredSalary),
    categoryScores,
    findings,
    positiveSignals,
    entities,
    domainIntel,
    recommendations,
    recommendationsHi,
    safeReplyTemplate: `Subject: Verification Request\n\nHello,\n\nPlease confirm this recruitment communication from an official corporate email domain for ${scan.claimedCompany || "your organization"} without any upfront registration or deposit fees.\n\nRegards,\n[Your Name]`,
    aiAudit,
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex items-center justify-between">
        <Link
          href="/history"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Scan History
        </Link>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Saved on{" "}
          {new Date(scan.createdAt).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </span>
      </div>

      <ReportView
        result={result}
        rawText={scan.rawText}
        scanId={scan.id}
        initialFeedback={scan.userFeedback}
      />
    </div>
  );
}
