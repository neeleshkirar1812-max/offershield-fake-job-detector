import Link from "next/link";
import {
  ExternalLink,
  Mail,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PROJECT_INFO } from "@/lib/project-info";

const QUICK_LINKS = [
  { href: "/", label: "Job & Offer Scanner" },
  { href: "/verify", label: "Verify Recruiter / Domain" },
  { href: "/history", label: "Scan History" },
  { href: "/scam-patterns", label: "Fresher Scam Playbook" },
  { href: "/analytics", label: "Threat Analytics" },
];

export function Footer() {
  return (
    <footer className="no-print relative mt-14 border-t border-slate-200 bg-white/95 text-slate-700 dark:border-slate-800/90 dark:bg-[#070b13]/95 dark:text-slate-300">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-500/50 to-transparent" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand & Group Contact */}
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/20 ring-1 ring-black/5 dark:ring-white/15">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  {PROJECT_INFO.appName}
                </p>
                <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                  {PROJECT_INFO.groupName}
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {PROJECT_INFO.tagline}
            </p>

            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-[#0d1422]">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {PROJECT_INFO.projectTitle}
              </p>
              <a
                href={`mailto:${PROJECT_INFO.contactEmail}`}
                className="flex items-center gap-2 font-medium text-sky-700 transition hover:text-sky-600 dark:text-sky-300 dark:hover:text-sky-200"
              >
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{PROJECT_INFO.contactEmail}</span>
              </a>
              <div className="pt-0.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live 7-Axis Scam Protection
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Project Team Members */}
          <div className="space-y-3 lg:col-span-4">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              <Users className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              Project Team &amp; Contributors
            </h3>
            <div className="space-y-2.5">
              {PROJECT_INFO.teamMembers.map((member) => (
                <div
                  key={member.name}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/90 p-3 transition hover:border-sky-300 dark:border-slate-800/90 dark:bg-[#0d1422] dark:hover:border-slate-700"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/15 to-indigo-500/20 text-xs font-extrabold text-sky-700 ring-1 ring-sky-500/25 dark:text-sky-300">
                    {member.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {member.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {member.role}
                    </p>
                    {member.email && (
                      <a
                        href={`mailto:${member.email}`}
                        className="mt-0.5 inline-flex items-center gap-1 truncate text-[11px] font-medium text-sky-700 hover:underline dark:text-sky-300"
                      >
                        <Mail className="h-3 w-3 shrink-0" />
                        <span className="truncate">{member.email}</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: Navigation & Cybercrime Helpline */}
          <div className="space-y-4 lg:col-span-4">
            <div>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                Platform Modules
              </h3>
              <ul className="grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-1">
                {QUICK_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 py-0.5 text-slate-600 transition hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300"
                    >
                      <span className="text-sky-500">›</span>
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 rounded-2xl border border-red-500/25 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-950/20">
              <p className="flex items-center gap-1.5 text-xs font-bold text-red-700 dark:text-red-200">
                <ShieldAlert className="h-4 w-4 text-red-600 dark:text-red-400" />
                Report Recruitment Fraud
              </p>
              <p className="text-[11px] leading-relaxed text-red-900/80 dark:text-slate-300">
                Never pay registration, welcome-kit, or security deposits. If cheated, report immediately:
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1 font-semibold text-red-700 dark:bg-red-500/15 dark:text-red-200">
                  <PhoneCall className="h-3 w-3" />
                  Helpline {PROJECT_INFO.helplineNumber}
                </span>
                <a
                  href={PROJECT_INFO.cybercrimePortal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
                >
                  cybercrime.gov.in
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-5 text-[11px] text-slate-500 dark:border-slate-800/80 sm:flex-row">
          <p>
            © 2026 {PROJECT_INFO.groupName} • {PROJECT_INFO.projectTitle}
          </p>
          <p>Built for Freshers &amp; Job Seekers • Next.js &amp; PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
}
