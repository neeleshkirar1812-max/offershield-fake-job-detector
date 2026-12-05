"use client";

import type { Finding, Severity } from "@/lib/analyzer/types";

interface EvidenceHighlighterProps {
  text: string;
  findings: Finding[];
  activeFindingId?: string | null;
  onSelectFinding?: (id: string) => void;
}

interface HighlightSpan {
  start: number;
  end: number;
  finding: Finding;
}

const SEVERITY_MARK_STYLES: Record<Severity, string> = {
  CRITICAL:
    "bg-red-500/20 text-red-900 border-b-2 border-red-500 hover:bg-red-500/30 dark:bg-red-500/25 dark:text-red-100 dark:border-red-400",
  HIGH: "bg-orange-500/20 text-orange-950 border-b-2 border-orange-500 hover:bg-orange-500/30 dark:bg-orange-500/25 dark:text-orange-100 dark:border-orange-400",
  MEDIUM:
    "bg-yellow-400/25 text-yellow-950 border-b-2 border-yellow-500 hover:bg-yellow-400/35 dark:bg-yellow-500/20 dark:text-yellow-100 dark:border-yellow-400",
  LOW: "bg-sky-500/20 text-sky-950 border-b-2 border-sky-500 hover:bg-sky-500/30 dark:bg-sky-500/20 dark:text-sky-100 dark:border-sky-400",
};

function buildNonOverlappingSpans(
  textLength: number,
  findings: Finding[]
): HighlightSpan[] {
  const candidates: HighlightSpan[] = findings
    .filter(
      (f): f is Finding & { startIndex: number; endIndex: number } =>
        typeof f.startIndex === "number" &&
        typeof f.endIndex === "number" &&
        f.startIndex >= 0 &&
        f.endIndex > f.startIndex &&
        f.endIndex <= textLength
    )
    .map((f) => ({ start: f.startIndex, end: f.endIndex, finding: f }))
    .sort((a, b) => b.finding.weight - a.finding.weight || a.start - b.start);

  const accepted: HighlightSpan[] = [];
  for (const span of candidates) {
    const overlaps = accepted.some(
      (a) => !(span.end <= a.start || span.start >= a.end)
    );
    if (!overlaps) {
      accepted.push(span);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

export function EvidenceHighlighter({
  text,
  findings,
  activeFindingId,
  onSelectFinding,
}: EvidenceHighlighterProps) {
  const spans = buildNonOverlappingSpans(text.length, findings);

  if (spans.length === 0) {
    return (
      <pre className="whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0b111e] dark:text-slate-300">
        {text}
      </pre>
    );
  }

  const segments: React.ReactNode[] = [];
  let cursor = 0;

  for (const span of spans) {
    if (span.start > cursor) {
      segments.push(
        <span key={`plain-${cursor}`}>{text.slice(cursor, span.start)}</span>
      );
    }

    const isSelected = activeFindingId === span.finding.id;
    const style = SEVERITY_MARK_STYLES[span.finding.severity];

    segments.push(
      <mark
        key={`mark-${span.finding.id}`}
        role="button"
        tabIndex={0}
        title={`${span.finding.severity}: ${span.finding.title}`}
        onClick={() => onSelectFinding?.(span.finding.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelectFinding?.(span.finding.id);
          }
        }}
        className={`cursor-pointer rounded px-1 py-0.5 transition ${style} ${
          isSelected ? "ring-2 ring-sky-500 dark:ring-white/80" : ""
        }`}
      >
        {text.slice(span.start, span.end)}
      </mark>
    );

    cursor = span.end;
  }

  if (cursor < text.length) {
    segments.push(<span key={`plain-end`}>{text.slice(cursor)}</span>);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
        <span>
          {spans.length} highlighted scam indicator{spans.length > 1 ? "s" : ""} — click any highlight to inspect rule details
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-red-500/70" /> Critical
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-orange-500/70" /> High
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-yellow-500/70" /> Medium
          </span>
        </div>
      </div>
      <div className="max-h-96 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-[#0b111e] dark:text-slate-200">
        {segments}
      </div>
    </div>
  );
}
