"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  History,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Scanner", icon: ShieldAlert },
  { href: "/verify", label: "Verify Domain", icon: SearchCheck },
  { href: "/history", label: "Scan History", icon: History },
  { href: "/scam-patterns", label: "Scam Playbook", icon: BookOpen },
  { href: "/analytics", label: "Threat Analytics", icon: BarChart3 },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-[#090d16]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/20 ring-1 ring-white/15 transition group-hover:scale-105">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">
                OfferShield
              </span>
              <span className="hidden rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300 xl:inline-block">
                Fresher Guard
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 md:block">
              Fake Job &amp; Offer Letter Forensics
            </p>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-1 py-0.5 sm:justify-end">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition lg:px-3 lg:py-2 lg:text-[13px] ${
                  active
                    ? "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30"
                    : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
