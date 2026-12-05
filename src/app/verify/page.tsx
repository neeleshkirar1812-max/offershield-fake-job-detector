"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  Globe,
  Loader2,
  Search,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import type { DomainIntel } from "@/lib/analyzer/types";

interface CommunityReport {
  id: string;
  reportedEntity: string;
  entityType: string;
  impersonatedBrand: string | null;
  feeDemanded: string | null;
  notes: string;
  reportCount: number;
  updatedAt: string;
}

export default function VerifyPage() {
  const [emailOrDomain, setEmailOrDomain] = useState("");
  const [claimedCompany, setClaimedCompany] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<{
    input: string;
    domain: string;
    domainIntel: DomainIntel;
    communityReports: CommunityReport[];
  } | null>(null);

  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [registrySearch, setRegistrySearch] = useState("");
  const [loadingRegistry, setLoadingRegistry] = useState(true);

  const loadRegistry = async (q = "") => {
    setLoadingRegistry(true);
    try {
      const res = await fetch(`/api/community-report?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (res.ok) setReports(data.reports || []);
    } finally {
      setLoadingRegistry(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/community-report")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (active && ok) setReports(data.reports || []);
      })
      .finally(() => {
        if (active) setLoadingRegistry(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOrDomain.trim()) return;
    setChecking(true);
    try {
      const res = await fetch("/api/domain-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emailOrDomain: emailOrDomain.trim(),
          claimedCompany: claimedCompany.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Check failed");
      setCheckResult(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Check failed");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-[#111827] dark:shadow-xl">
        <div className="max-w-2xl space-y-2">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Verify Recruiter Email, Domain &amp; Threat Registry
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Instantly check whether a recruiter&apos;s email or portal domain belongs to the real company, inspect live MX/SPF/DMARC &amp; RDAP registration age, and search community-reported scam contacts.
          </p>
        </div>

        <form onSubmit={handleVerify} className="mt-5 grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
              Recruiter Email, Domain, or Career URL
            </label>
            <input
              type="text"
              value={emailOrDomain}
              onChange={(e) => setEmailOrDomain(e.target.value)}
              placeholder="e.g. hr@infosys-careers-india.xyz"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-500"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
              Claimed Employer (Optional)
            </label>
            <input
              type="text"
              value={claimedCompany}
              onChange={(e) => setClaimedCompany(e.target.value)}
              placeholder="e.g. Infosys, TCS, Amazon"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-500"
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              disabled={checking || !emailOrDomain.trim()}
              className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-sky-500 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {checking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Globe className="h-4 w-4" />
              )}
              Run Domain Check
            </button>
          </div>
        </form>

        {checkResult && (
          <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#0b111e]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Checked Domain</p>
                <p className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                  {checkResult.domain}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                {checkResult.domainIntel.officialBrandMatch?.isVerifiedOfficial && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Official {checkResult.domainIntel.officialBrandMatch.brand} Domain
                  </span>
                )}
                {(checkResult.domainIntel.isFreeWebmail ||
                  checkResult.domainIntel.officialBrandMatch?.isLookalike ||
                  checkResult.domainIntel.isSuspiciousTld ||
                  checkResult.communityReports.length > 0) && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-red-700 dark:bg-red-500/15 dark:text-red-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    High Risk Indicator
                  </span>
                )}
              </div>
            </div>

            <div className="grid gap-3 text-xs sm:grid-cols-4">
              <InfoCell
                label="Mail Server (MX)"
                value={
                  checkResult.domainIntel.hasMx === true
                    ? `Active (${checkResult.domainIntel.mxRecords[0] || "OK"})`
                    : checkResult.domainIntel.hasMx === false
                    ? "Missing / None"
                    : "Unchecked"
                }
              />
              <InfoCell
                label="SPF / DMARC"
                value={`${checkResult.domainIntel.hasSpf ? "SPF OK" : "No SPF"} • ${
                  checkResult.domainIntel.hasDmarc ? "DMARC OK" : "No DMARC"
                }`}
              />
              <InfoCell
                label="Registration Age"
                value={
                  checkResult.domainIntel.domainAgeDays !== null
                    ? `${checkResult.domainIntel.domainAgeDays} days (${checkResult.domainIntel.domainCreatedAt})`
                    : checkResult.domainIntel.isFreeWebmail
                    ? "Consumer Webmail"
                    : "Unavailable"
                }
              />
              <InfoCell
                label="Registry Alerts"
                value={`${checkResult.communityReports.length} report(s)`}
              />
            </div>

            {checkResult.domainIntel.notes.length > 0 && (
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {checkResult.domainIntel.notes.map((n, i) => (
                  <li key={i}>• {n}</li>
                ))}
              </ul>
            )}

            {checkResult.communityReports.length > 0 && (
              <div className="rounded-lg border border-red-500/40 bg-red-50 p-3 text-xs text-red-800 dark:bg-red-950/30 dark:text-red-200">
                <strong>Threat Registry Match:</strong>{" "}
                {checkResult.communityReports[0].notes} (Reported{" "}
                {checkResult.communityReports[0].reportCount}x)
              </div>
            )}
          </div>
        )}
      </section>

      {/* Community Threat Registry */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-[#111827] dark:shadow-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <ShieldAlert className="h-5 w-5 text-red-500 dark:text-red-400" />
              Reported Fake Recruiters, Domains &amp; UPI IDs
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Crowdsourced threat intelligence checked automatically on every OfferShield scan.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadRegistry(registrySearch);
            }}
            className="flex gap-2"
          >
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={registrySearch}
                onChange={(e) => setRegistrySearch(e.target.value)}
                placeholder="Search email, UPI, brand..."
                className="rounded-lg border border-slate-300 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Filter
            </button>
          </form>
        </div>

        {loadingRegistry ? (
          <div className="flex items-center justify-center py-10 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading threat registry...
          </div>
        ) : reports.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching scam reports found.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {reports.map((r) => (
              <div
                key={r.id}
                className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0b111e]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="rounded border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:text-red-300">
                      {r.entityType}
                    </span>
                    <p className="mt-1.5 break-all font-mono text-sm font-semibold text-slate-900 dark:text-white">
                      {r.reportedEntity}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-slate-800 dark:text-amber-300">
                    <Flag className="h-3 w-3" /> {r.reportCount}x
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                  {r.impersonatedBrand && (
                    <span>
                      Impersonated:{" "}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {r.impersonatedBrand}
                      </strong>
                    </span>
                  )}
                  {r.feeDemanded && (
                    <span>
                      Fee Demanded:{" "}
                      <strong className="text-red-600 dark:text-red-300">
                        {r.feeDemanded}
                      </strong>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{r.notes}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#111827]">
      <p className="text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}
