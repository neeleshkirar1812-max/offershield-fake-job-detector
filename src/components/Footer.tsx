import Link from "next/link";
import {
  ExternalLink,
  Github,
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
    <footer className="no-print mt-12 border-t border-slate-800/90 bg-[#070b13]/95">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          {/* Brand, Group & Contact */}
          <div className="space-y-4 md:col-span-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/20 ring-1 ring-white/15">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-bold text-white">
                  {PROJECT_INFO.appName}
                </p>
                <p className="text-xs font-medium text-sky-400">
                  {PROJECT_INFO.groupName}
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-400">
              {PROJECT_INFO.tagline}
            </p>

            <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0d1422] p-3.5 text-xs">
              <p className="font-semibold text-slate-200">
                {PROJECT_INFO.projectTitle}
              </p>
              <a
                href={`mailto:${PROJECT_INFO.contactEmail}`}
                className="flex items-center gap-2 text-sky-300 transition hover:text-sky-200"
              >
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{PROJECT_INFO.contactEmail}</span>
              </a>
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={PROJECT_INFO.githubRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-sky-500/50 hover:text-white"
                >
                  <Github className="h-3.5 w-3.5" />
                  GitHub Repo
                </a>
                <a
                  href={PROJECT_INFO.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                >
                  <ExternalLink className="h-3 w-3" />
                  Live Deploy
                </a>
              </div>
            </div>
          </div>

          {/* Team Members */}
          <div className="space-y-3 md:col-span-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Users className="h-4 w-4 text-sky-400" />
              Project Team ({PROJECT_INFO.groupName})
            </h3>
            <div className="space-y-2.5">
              {PROJECT_INFO.teamMembers.map((member) => (
                <div
                  key={member.githubHandle}
                  className="rounded-xl border border-slate-800/90 bg-[#0d1422] p-3 transition hover:border-slate-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-white">{member.name}</p>
                    <a
                      href={member.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 font-mono text-[10px] text-sky-300 hover:border-sky-500/50 hover:text-sky-200"
                    >
                      <Github className="h-3 w-3" />@{member.githubHandle}
                    </a>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {member.role}
                  </p>
                  {member.email && (
                    <a
                      href={`mailto:${member.email}`}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-sky-300"
                    >
                      <Mail className="h-3 w-3 text-slate-500" />
                      {member.email}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Quick Navigation + Helpline */}
          <div className="space-y-4 md:col-span-4">
            <div>
              <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                Platform Modules
              </h3>
              <ul className="grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-1">
                {QUICK_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-block py-0.5 text-slate-400 transition hover:text-sky-300"
                    >
                      → {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-red-500/30 bg-red-950/20 p-3.5 space-y-1.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-red-200">
                <ShieldAlert className="h-4 w-4 text-red-400" />
                Report Recruitment Fraud
              </p>
              <p className="text-[11px] leading-relaxed text-slate-300">
                Never pay registration, kit, or verification deposits. If scammed, act immediately:
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-md border border-red-500/40 bg-red-500/15 px-2 py-0.5 font-semibold text-red-200">
                  <PhoneCall className="h-3 w-3" />
                  Helpline {PROJECT_INFO.helplineNumber}
                </span>
                <a
                  href={PROJECT_INFO.cybercrimePortal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:underline"
                >
                  cybercrime.gov.in
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-800/80 pt-5 text-[11px] text-slate-500 sm:flex-row">
          <p>
            © 2026 {PROJECT_INFO.groupName} • {PROJECT_INFO.projectTitle}
          </p>
          <p>
            Built with Next.js 16, TypeScript, Tailwind CSS &amp; Prisma PostgreSQL
          </p>
        </div>
      </div>
    </footer>
  );
}
