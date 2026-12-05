"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, BarChart3, Flag, Loader2, ShieldAlert, TrendingUp } from "lucide-react";

interface AnalyticsData {
  totalScans: number;
  averageRiskScore: number;
  scamDetectionRate: number;
  communityReportCount: number;
  riskBuckets: {
    CRITICAL: number;
    HIGH: number;
    MODERATE: number;
    LOW: number;
  };
  byInputType: Record<string, number>;
  topRules: Array<{ ruleCode: string; title: string; count: number; severity: string }>;
  topImpersonatedBrands: Array<{ brand: string; count: number }>;
  topReports: Array<{
    id: string;
    reportedEntity: string;
    entityType: string;
    impersonatedBrand: string | null;
    reportCount: number;
  }>;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((res) => res.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-slate-500 dark:text-slate-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading threat telemetry...
      </div>
    );
  }

  const maxRuleCount = Math.max(1, ...data.topRules.map((r) => r.count));
  const totalBucketScans = Math.max(1, data.totalScans);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
          <BarChart3 className="h-6 w-6 text-sky-600 dark:text-sky-400" />
          Scam Pattern Analytics &amp; Threat Telemetry
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Live breakdown of scanned offers, high-frequency scam tactics, and impersonated brands from OfferShield&apos;s threat database.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Scans Analyzed"
          value={String(data.totalScans)}
          sub="Job posts, emails & offer letters"
          accent="text-sky-600 dark:text-sky-400"
          borderAccent="border-t-sky-500"
        />
        <KpiCard
          label="High / Critical Scam Rate"
          value={`${data.scamDetectionRate}%`}
          sub="Submissions scoring >= 50 risk"
          accent="text-red-600 dark:text-red-400"
          borderAccent="border-t-red-500"
        />
        <KpiCard
          label="Average Risk Score"
          value={`${data.averageRiskScore}/100`}
          sub="Across all recorded scans"
          accent="text-amber-600 dark:text-amber-400"
          borderAccent="border-t-amber-500"
        />
        <KpiCard
          label="Reported Scam Entities"
          value={String(data.communityReportCount)}
          sub="Emails, domains, UPI & Telegram"
          accent="text-emerald-600 dark:text-emerald-400"
          borderAccent="border-t-emerald-500"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Risk Distribution */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] lg:col-span-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <TrendingUp className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            Risk Tier Distribution
          </h2>
          <div className="space-y-3">
            {(
              [
                { key: "CRITICAL", label: "Critical Risk (75–100)", color: "bg-red-500" },
                { key: "HIGH", label: "High Risk (50–74)", color: "bg-orange-500" },
                { key: "MODERATE", label: "Moderate Caution (25–49)", color: "bg-yellow-500" },
                { key: "LOW", label: "Low Risk (0–24)", color: "bg-emerald-500" },
              ] as const
            ).map((bucket) => {
              const count = data.riskBuckets[bucket.key];
              const pct = Math.round((count / totalBucketScans) * 100);
              return (
                <div key={bucket.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700 dark:text-slate-200">
                      {bucket.label}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${bucket.color}`}
                      style={{ width: `${Math.max(pct, count > 0 ? 5 : 1)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Scans by Document Type
            </h3>
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              {Object.entries(data.byInputType).map(([type, count]) => (
                <div
                  key={type}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#0b111e]"
                >
                  <span className="truncate text-slate-700 dark:text-slate-300">
                    {type.replace("_", " ")}
                  </span>
                  <span className="shrink-0 font-mono font-bold text-slate-900 dark:text-white">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top Triggered Rules */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827] lg:col-span-7">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <AlertTriangle className="h-4 w-4 text-orange-500 dark:text-orange-400" />
            Most Frequent Scam Indicators Triggered
          </h2>
          {data.topRules.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No findings recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.topRules.map((rule) => (
                <div key={rule.ruleCode} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {rule.title}
                    </span>
                    <span className="shrink-0 font-mono text-slate-500 dark:text-slate-400">
                      {rule.count}x
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        rule.severity === "CRITICAL" ? "bg-red-500" : "bg-orange-500"
                      }`}
                      style={{
                        width: `${Math.round((rule.count / maxRuleCount) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Impersonated Brands */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <ShieldAlert className="h-4 w-4 text-red-500 dark:text-red-400" />
            Most Impersonated Employers (Risk &gt;= 50)
          </h2>
          {data.topImpersonatedBrands.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No high-risk brand impersonations logged yet.
            </p>
          ) : (
            <div className="space-y-2">
              {data.topImpersonatedBrands.map((b) => (
                <div
                  key={b.brand}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0b111e]"
                >
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {b.brand}
                  </span>
                  <span className="rounded-full bg-red-500/10 px-2.5 py-0.5 font-mono font-bold text-red-700 dark:bg-red-500/15 dark:text-red-300">
                    {b.count} scan(s)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Most Reported Threat Entities */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <Flag className="h-4 w-4 text-amber-500 dark:text-amber-400" />
            Top Reported Scam Contacts
          </h2>
          <div className="space-y-2">
            {data.topReports.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0b111e]"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono font-semibold text-slate-900 dark:text-white">
                    {r.reportedEntity}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {r.entityType} {r.impersonatedBrand ? `• ${r.impersonatedBrand}` : ""}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono font-bold text-amber-700 dark:text-amber-300">
                  {r.reportCount}x
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  accent,
  borderAccent,
}: {
  label: string;
  value: string;
  sub: string;
  accent: string;
  borderAccent: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 border-t-2 ${borderAccent} bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827] dark:shadow-lg`}
    >
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className={`mt-2 text-3xl font-extrabold ${accent}`}>{value}</p>
      <p className="mt-1 text-[11px] text-slate-500">{sub}</p>
    </div>
  );
}
