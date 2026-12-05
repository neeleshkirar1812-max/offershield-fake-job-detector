"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Loader2,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { RiskLevel } from "@/lib/analyzer/types";
import { getRiskStyle } from "@/components/RiskGauge";

interface ScanSummary {
  id: string;
  inputType: string;
  title: string;
  claimedCompany: string | null;
  recruiterEmail: string | null;
  recruiterDomain: string | null;
  jobTitle: string | null;
  offeredSalary: string | null;
  riskScore: number;
  riskLevel: RiskLevel;
  verdictSummary: string;
  isSample: boolean;
  userFeedback: string | null;
  createdAt: string;
}

export default function HistoryPage() {
  const [scans, setScans] = useState<ScanSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const fetchScans = async (query = q, risk = riskFilter, type = typeFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (risk !== "ALL") params.set("riskLevel", risk);
      if (type !== "ALL") params.set("inputType", type);
      if (query.trim()) params.set("q", query.trim());

      const res = await fetch(`/api/scans?${params.toString()}`);
      const data = await res.json();
      if (res.ok) setScans(data.scans || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (riskFilter !== "ALL") params.set("riskLevel", riskFilter);
    if (typeFilter !== "ALL") params.set("inputType", typeFilter);
    if (q.trim()) params.set("q", q.trim());

    fetch(`/api/scans?${params.toString()}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (active && ok) setScans(data.scans || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [riskFilter, typeFilter]);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/scans/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setScans((prev) => prev.filter((s) => s.id !== id));
      toast.success("Scan removed from history.");
    } catch {
      toast.error("Failed to delete scan.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Scan History &amp; Saved Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review past job post, email, and offer letter forensic reports saved in the OfferShield database.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <ShieldAlert className="h-4 w-4" />
          New Forensic Scan
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#111827] sm:flex-row sm:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchScans();
          }}
          className="flex flex-1 gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search company, recruiter email, domain, or role..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-500"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          <select
            value={riskFilter}
            onChange={(e) => {
              setLoading(true);
              setRiskFilter(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0b111e] dark:text-slate-200"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="CRITICAL">Critical (75–100)</option>
            <option value="HIGH">High (50–74)</option>
            <option value="MODERATE">Moderate (25–49)</option>
            <option value="LOW">Low (0–24)</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setLoading(true);
              setTypeFilter(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0b111e] dark:text-slate-200"
          >
            <option value="ALL">All Formats</option>
            <option value="OFFER_LETTER">Offer Letter</option>
            <option value="EMAIL">Email</option>
            <option value="JOB_POST">Job Post</option>
            <option value="RECRUITER_PROFILE">Recruiter Profile</option>
          </select>
        </div>
      </div>

      {/* Results List */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading saved reports...
        </div>
      ) : scans.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-400">
          No scans match your filters. Run a new scan from the main workspace!
        </div>
      ) : (
        <div className="space-y-3">
          {scans.map((scan) => {
            const style = getRiskStyle(scan.riskLevel);
            return (
              <div
                key={scan.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-700 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#0b111e]">
                    <span className={`text-xl font-extrabold ${style.text}`}>
                      {scan.riskScore}
                    </span>
                    <span className="text-[9px] uppercase text-slate-500">Risk</span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-bold ${style.badge}`}
                      >
                        {scan.riskLevel}
                      </span>
                      <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {scan.inputType.replace("_", " ")}
                      </span>
                      {scan.isSample && (
                        <span className="rounded border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] text-indigo-700 dark:text-indigo-300">
                          Demo Seed
                        </span>
                      )}
                      {scan.userFeedback && (
                        <span className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                          Marked: {scan.userFeedback.replace("_", " ")}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/report/${scan.id}`}
                      className="block text-base font-bold text-slate-900 hover:text-sky-600 dark:text-white dark:hover:text-sky-300"
                    >
                      {scan.title}
                    </Link>

                    <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                      {scan.verdictSummary}
                    </p>

                    <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-slate-500">
                      {scan.recruiterEmail && <span>{scan.recruiterEmail}</span>}
                      {scan.offeredSalary && <span>Pay: {scan.offeredSalary}</span>}
                      <span>
                        {new Date(scan.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/report/${scan.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    View Report
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(scan.id)}
                    title="Delete scan"
                    className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-500 hover:border-red-500/40 hover:text-red-600 dark:border-slate-800 dark:bg-[#0b111e] dark:text-slate-400 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
