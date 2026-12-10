"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Flag,
  Globe,
  Layers,
  Loader2,
  PlusCircle,
  Search,
  ShieldAlert,
  ThumbsUp,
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

interface DomainCheckItem {
  input: string;
  domain: string;
  domainIntel: DomainIntel;
  communityReports: CommunityReport[];
}

const ENTITY_FILTERS = ["ALL", "EMAIL", "DOMAIN", "UPI", "PHONE", "TELEGRAM"] as const;

export default function VerifyPage() {
  const [mode, setMode] = useState<"single" | "batch">("single");
  const [emailOrDomain, setEmailOrDomain] = useState("");
  const [batchText, setBatchText] = useState("");
  const [claimedCompany, setClaimedCompany] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<DomainCheckItem | null>(null);
  const [batchResults, setBatchResults] = useState<DomainCheckItem[]>([]);

  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [registrySearch, setRegistrySearch] = useState("");
  const [entityFilter, setEntityFilter] = useState<string>("ALL");
  const [loadingRegistry, setLoadingRegistry] = useState(true);

  const [showReportForm, setShowReportForm] = useState(false);
  const [newEntity, setNewEntity] = useState("");
  const [newEntityType, setNewEntityType] = useState<
    "EMAIL" | "DOMAIN" | "UPI" | "PHONE" | "TELEGRAM"
  >("EMAIL");
  const [newBrand, setNewBrand] = useState("");
  const [newFee, setNewFee] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [endorsedIds, setEndorsedIds] = useState<string[]>([]);
  const [endorsingId, setEndorsingId] = useState<string | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem("offershield_endorsed");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setEndorsedIds(parsed);
        }
      } catch {
        // ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const loadRegistry = async (q = registrySearch, type = entityFilter) => {
    setLoadingRegistry(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (type !== "ALL") params.set("entityType", type);
      const res = await fetch(`/api/community-report?${params.toString()}`);
      const data = await res.json();
      if (res.ok) setReports(data.reports || []);
    } finally {
      setLoadingRegistry(false);
    }
  };

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (entityFilter !== "ALL") params.set("entityType", entityFilter);
    if (registrySearch.trim()) params.set("q", registrySearch.trim());

    fetch(`/api/community-report?${params.toString()}`)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityFilter]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "single") {
      if (!emailOrDomain.trim()) return;
      setChecking(true);
      setBatchResults([]);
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
      return;
    }

    const items = batchText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3)
      .slice(0, 10);
    if (items.length === 0) {
      toast.error("Paste 1 to 10 recruiter emails or domains (one per line).");
      return;
    }
    setChecking(true);
    setCheckResult(null);
    try {
      const res = await fetch("/api/domain-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          claimedCompany: claimedCompany.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Batch check failed");
      setBatchResults(data.results || []);
      toast.success(`Checked ${(data.results || []).length} contact(s).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Batch check failed");
    } finally {
      setChecking(false);
    }
  };

  const handleSubmitNewReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newEntity.trim().length < 3 || newNotes.trim().length < 5) {
      toast.error("Please provide the scam contact and a brief description.");
      return;
    }
    setSubmittingReport(true);
    try {
      const res = await fetch("/api/community-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportedEntity: newEntity.trim(),
          entityType: newEntityType,
          impersonatedBrand: newBrand.trim() || undefined,
          feeDemanded: newFee.trim() || undefined,
          notes: newNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit report");
      toast.success(
        data.incremented
          ? "Updated existing threat report (+1)."
          : "Added scam contact to OfferShield Threat Registry!"
      );
      setNewEntity("");
      setNewBrand("");
      setNewFee("");
      setNewNotes("");
      setShowReportForm(false);
      await loadRegistry(registrySearch, entityFilter);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit report.");
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleEndorseReport = async (id: string) => {
    if (endorsedIds.includes(id) || endorsingId) return;
    setEndorsingId(id);
    try {
      const res = await fetch("/api/community-report", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not confirm threat report.");
      setReports((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, reportCount: data.report.reportCount } : item
        )
      );
      const next = [...endorsedIds, id];
      setEndorsedIds(next);
      try {
        window.localStorage.setItem("offershield_endorsed", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      toast.success("Confirmed threat report (+1).");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Confirmation failed.");
    } finally {
      setEndorsingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-[#111827] dark:shadow-xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Verify Recruiter Email, Domain &amp; Threat Registry
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Check single or batch recruiter emails/domains against official employer records, live MX/SPF/DMARC &amp; RDAP registration age, and community-reported scam contacts.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold">
              <a
                href="https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
              >
                <ExternalLink className="h-3 w-3" />
                MCA CIN Master Data
              </a>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1 text-red-700 hover:bg-red-500/20 dark:text-red-300"
              >
                <ExternalLink className="h-3 w-3" />
                cybercrime.gov.in (1930)
              </a>
              <a
                href="https://sancharsaathi.gov.in/sfc/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
              >
                <ExternalLink className="h-3 w-3" />
                Chakshu Scam Number Report
              </a>
            </div>
          </div>
          <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode("single")}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                mode === "single"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-sky-500 dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Single Check
            </button>
            <button
              type="button"
              onClick={() => setMode("batch")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold transition ${
                mode === "batch"
                  ? "bg-white text-slate-900 shadow-sm dark:bg-sky-500 dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Batch (Up to 10)
            </button>
          </div>
        </div>

        <form onSubmit={handleVerify} className="mt-5 grid gap-3 sm:grid-cols-12">
          {mode === "single" ? (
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
          ) : (
            <div className="sm:col-span-5">
              <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Paste Up to 10 Recruiter Emails / Domains (One Per Line)
              </label>
              <textarea
                rows={3}
                value={batchText}
                onChange={(e) => setBatchText(e.target.value)}
                placeholder={"hr@tcs.com\nhr.tcs@gmail.com\noffer@infosys-careers-india.xyz"}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b111e] dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
          )}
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
              disabled={
                checking ||
                (mode === "single" ? !emailOrDomain.trim() : !batchText.trim())
              }
              className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-sky-500 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {checking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Globe className="h-4 w-4" />
              )}
              {mode === "single" ? "Run Domain Check" : "Run Batch Check"}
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

        {/* Batch Results Table */}
        {batchResults.length > 0 && (
          <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Input</th>
                  <th className="px-4 py-3 font-semibold">Domain</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">MX / Age</th>
                  <th className="px-4 py-3 font-semibold">Registry Alerts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-[#0b111e]">
                {batchResults.map((item) => {
                  const risky =
                    item.domainIntel.isFreeWebmail ||
                    item.domainIntel.isSuspiciousTld ||
                    item.domainIntel.officialBrandMatch?.isLookalike ||
                    item.communityReports.length > 0;
                  return (
                    <tr key={item.input}>
                      <td className="px-4 py-3 font-mono text-slate-900 dark:text-white">
                        {item.input}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">
                        {item.domain}
                      </td>
                      <td className="px-4 py-3">
                        {item.domainIntel.officialBrandMatch?.isVerifiedOfficial ? (
                          <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                            Official Brand
                          </span>
                        ) : risky ? (
                          <span className="rounded border border-red-500/40 bg-red-500/10 px-2 py-0.5 font-semibold text-red-700 dark:text-red-300">
                            Risky / Spoof
                          </span>
                        ) : (
                          <span className="rounded border border-slate-300 bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Verify Manually
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        {item.domainIntel.hasMx ? "MX OK" : "No MX"} •{" "}
                        {item.domainIntel.domainAgeDays !== null
                          ? `${item.domainIntel.domainAgeDays}d`
                          : "N/A"}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">
                        {item.communityReports.length > 0
                          ? `${item.communityReports[0].reportCount}x Reported`
                          : "Clean"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Community Threat Registry */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-[#111827] dark:shadow-xl">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <ShieldAlert className="h-5 w-5 text-red-500 dark:text-red-400" />
              Reported Fake Recruiters, Domains &amp; UPI IDs
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Crowdsourced threat intelligence checked automatically on every OfferShield scan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowReportForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-500/20 dark:text-red-300"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Report Scam Contact
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadRegistry(registrySearch, entityFilter);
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
        </div>

        {/* Entity Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {ENTITY_FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setLoadingRegistry(true);
                setEntityFilter(t);
              }}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                entityFilter === t
                  ? "border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0b111e] dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Standalone Report Form */}
        {showReportForm && (
          <form
            onSubmit={handleSubmitNewReport}
            className="grid gap-3 rounded-xl border border-red-500/30 bg-red-50/60 p-4 dark:bg-red-950/15 sm:grid-cols-12"
          >
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Type
              </label>
              <select
                value={newEntityType}
                onChange={(e) =>
                  setNewEntityType(
                    e.target.value as "EMAIL" | "DOMAIN" | "UPI" | "PHONE" | "TELEGRAM"
                  )
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="EMAIL">EMAIL</option>
                <option value="DOMAIN">DOMAIN</option>
                <option value="UPI">UPI</option>
                <option value="PHONE">PHONE</option>
                <option value="TELEGRAM">TELEGRAM</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Scam Email / UPI / Domain / Handle
              </label>
              <input
                type="text"
                required
                value={newEntity}
                onChange={(e) => setNewEntity(e.target.value)}
                placeholder="e.g. scammer@okicici"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Impersonated Brand
              </label>
              <input
                type="text"
                value={newBrand}
                onChange={(e) => setNewBrand(e.target.value)}
                placeholder="e.g. TCS / Wipro"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Fee Demanded
              </label>
              <input
                type="text"
                value={newFee}
                onChange={(e) => setNewFee(e.target.value)}
                placeholder="e.g. ₹2,500"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs text-slate-600 dark:text-slate-400">
                Description
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Asked registration fee..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="shrink-0 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
                >
                  {submittingReport ? "..." : "Add"}
                </button>
              </div>
            </div>
          </form>
        )}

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
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-slate-800 dark:text-amber-300">
                      <Flag className="h-3 w-3" /> {r.reportCount}x
                    </span>
                    <button
                      type="button"
                      onClick={() => handleEndorseReport(r.id)}
                      disabled={endorsedIds.includes(r.id) || endorsingId === r.id}
                      title="Confirm you also encountered this scammer"
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                        endorsedIds.includes(r.id)
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" />
                      {endorsedIds.includes(r.id)
                        ? "Seen"
                        : endorsingId === r.id
                        ? "..."
                        : "Seen too (+1)"}
                    </button>
                  </div>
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
