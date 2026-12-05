import type { Metadata } from "next";
import { Toaster } from "sonner";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "OfferShield | Fake Job Offer & Scam Detector",
    template: "%s | OfferShield",
  },
  description:
    "Protect freshers and job seekers from registration fee scams, spoofed offer letters, and fake recruiter profiles with explainable 7-axis forensic scoring.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-full bg-[#090d16] text-slate-100 font-sans selection:bg-sky-500/30 selection:text-sky-100 cyber-grid"
      >
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <Toaster theme="dark" richColors position="top-right" />
      </body>
    </html>
  );
}
