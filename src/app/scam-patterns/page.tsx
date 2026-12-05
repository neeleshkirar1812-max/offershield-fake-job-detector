import { AlertOctagon, CheckCircle2, ExternalLink, PhoneCall, ShieldAlert } from "lucide-react";
import { KNOWN_BRANDS } from "@/lib/analyzer/brands";

const SCAM_TACTICS = [
  {
    title: "1. The \"Refundable\" Registration / ID Card Fee",
    severity: "CRITICAL",
    feeRange: "₹499 – ₹4,500",
    tactic:
      "Scammers send a realistic offer PDF bearing an MNC logo and ask for a small 'refundable security deposit', 'ID card generation charge', or 'document processing fee' via UPI.",
    countermeasure:
      "Legitimate companies never charge candidates at any stage of hiring—statutory deductions happen only from paid salary.",
  },
  {
    title: "2. Laptop / MacBook Security Deposit Trap",
    severity: "CRITICAL",
    feeRange: "₹2,500 – ₹12,000",
    tactic:
      "For remote roles, fake IT desks claim they are shipping a MacBook or welcome kit and demand a courier/insurance deposit first.",
    countermeasure:
      "Corporate IT ships assets directly using internal purchase orders; employees never pay upfront for work laptops.",
  },
  {
    title: "3. Spoofed MNC Domains & Gmail Recruiters",
    severity: "HIGH",
    feeRange: "Identity + Cash Loss",
    tactic:
      "Display name says 'Infosys HR' or 'TCS Onboarding', while the actual email comes from @gmail.com or a lookalike domain like @tcs-careers-india.xyz.",
    countermeasure:
      "Always inspect the exact domain after '@' and verify the Reply-To header. Use OfferShield's Verify Domain tab.",
  },
  {
    title: "4. Telegram / WhatsApp Prepaid Review & Crypto Tasks",
    severity: "CRITICAL",
    feeRange: "₹10,000 – ₹5,00,000+",
    tactic:
      "Victim gets ₹150–₹500 for liking YouTube videos or Google Maps reviews, then is lured into 'VIP prepaid merchant tasks' or USDT recharges that lock funds.",
    countermeasure:
      "No real marketing agency pays thousands daily to click like buttons or asks employees to deposit their own cash first.",
  },
  {
    title: "5. Mandatory Paid Training / Certification Before Joining",
    severity: "HIGH",
    feeRange: "₹3,000 – ₹25,000",
    tactic:
      "Fake consultancy firms guarantee placement after buying their ₹8,000 'mandatory certification' or 'project onboarding course'.",
    countermeasure:
      "Companies train new hires internally at company cost—never force freshers to buy third-party certificates before joining.",
  },
  {
    title: "6. KYC / Bank Passbook Harvesting & Money Mule Recruitment",
    severity: "CRITICAL",
    feeRange: "Legal Liability + Identity Theft",
    tactic:
      "Scammers demand Aadhaar, PAN, bank passbooks, or ask freshers to receive and forward 'client payments' into personal accounts for a commission.",
    countermeasure:
      "Never share KYC docs over WhatsApp/Gmail before portal verification, and never process third-party funds through your bank account.",
  },
];

const ANATOMY_COMPARISON = [
  {
    aspect: "Sender Email",
    fake: "hr.tcs.onboarding2026@gmail.com or @tcs-hiring.xyz",
    real: "careers@tcs.com / official company domain only",
  },
  {
    aspect: "Interview Process",
    fake: "Direct selection from resume, WhatsApp chat, or 2-min telephonic call",
    real: "Proctored online assessment + scheduled technical & HR video/in-person rounds",
  },
  {
    aspect: "Payment Request",
    fake: "₹1,500–₹4,500 refundable deposit via UPI / GPay / Razorpay link",
    real: "Zero fees at every stage — explicitly stated on offer letters",
  },
  {
    aspect: "Urgency & Pressure",
    fake: "\"Pay within 3 hours before 6 PM or seat goes to next candidate\"",
    real: "3–10 business days to review, ask questions, and sign on ATS portal",
  },
  {
    aspect: "Letter Structure",
    fake: "\"Dear Candidate\", missing CIN/registered office, generic lump-sum package",
    real: "Full legal name, unique Ref ID, CIN/address, itemized Fixed/Variable/PF CTC",
  },
];

export default function ScamPatternsPage() {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-[#111827] sm:p-8">
        <div className="max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <AlertOctagon className="h-3.5 w-3.5" />
            Fresher Protection Playbook
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            How Fake Job &amp; Offer Letter Scams Work
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Understand the exact psychological traps scammers use against freshers, compare fake vs. real offer letters side by side, and check official company hiring domains.
          </p>
        </div>
      </section>

      {/* 6 Major Scam Tactics */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {SCAM_TACTICS.map((item) => (
          <div
            key={item.title}
            className="flex flex-col justify-between space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#111827]"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-bold ${
                    item.severity === "CRITICAL"
                      ? "border-red-500/40 bg-red-500/10 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                      : "border-orange-500/40 bg-orange-500/10 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
                  }`}
                >
                  {item.severity}
                </span>
                <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
                  Typical loss: {item.feeRange}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {item.title}
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {item.tactic}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-500/5 dark:text-emerald-200">
              <strong>Golden Rule:</strong> {item.countermeasure}
            </div>
          </div>
        ))}
      </section>

      {/* Side-by-Side Offer Letter Anatomy */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Fake vs. Genuine Offer Letter: Side-by-Side Anatomy
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-3 pr-4 font-semibold">Checkpoint</th>
                <th className="py-3 pr-4 font-semibold text-red-600 dark:text-red-300">
                  Fake / Scam Offer
                </th>
                <th className="py-3 font-semibold text-emerald-700 dark:text-emerald-300">
                  Genuine Employer Offer
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {ANATOMY_COMPARISON.map((row) => (
                <tr key={row.aspect}>
                  <td className="py-3.5 pr-4 font-semibold text-slate-900 dark:text-white">
                    {row.aspect}
                  </td>
                  <td className="py-3.5 pr-4 text-red-700 dark:text-red-200/90">
                    <span className="inline-flex items-start gap-1.5">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500 dark:text-red-400" />
                      {row.fake}
                    </span>
                  </td>
                  <td className="py-3.5 text-emerald-800 dark:text-emerald-200/90">
                    <span className="inline-flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      {row.real}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official Company Domains Reference */}
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Verified Official Hiring Domains Directory ({KNOWN_BRANDS.length} Top Employers)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            OfferShield automatically checks recruiter emails and offer URLs against this verified domain registry.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {KNOWN_BRANDS.map((brand) => (
            <div
              key={brand.name}
              className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0b111e]"
            >
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {brand.name}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {brand.officialDomains.map((d) => (
                  <span
                    key={d}
                    className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-300"
                  >
                    @{d}
                  </span>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                {brand.hrPolicyNote}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Emergency Helplines */}
      <section className="rounded-2xl border border-red-500/30 bg-red-50 p-6 dark:bg-red-950/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg font-bold text-red-800 dark:text-red-200">
              <PhoneCall className="h-5 w-5 text-red-600 dark:text-red-400" />
              Already Paid or Shared Bank / Aadhaar Details? Act Immediately
            </h2>
            <p className="text-xs leading-relaxed text-red-950/80 dark:text-slate-300">
              1. Call National Cyber Crime Helpline <strong>1930</strong> (India) immediately to freeze fraudulent UPI/bank transfers. 2. File a complaint at <strong>cybercrime.gov.in</strong> (or <strong>reportfraud.ftc.gov</strong> in the US / Action Fraud in the UK). 3. Contact your bank to block compromised UPI handles or cards.
            </p>
          </div>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-500"
          >
            Report at cybercrime.gov.in
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </section>
    </div>
  );
}
