import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "OfferShield | Fake Job Offer & Scam Detector",
    template: "%s | OfferShield",
  },
  description:
    "Protect freshers and job seekers from registration-fee scams, spoofed offer letters, and fake recruiter profiles with explainable 7-axis forensic scoring.",
};

const THEME_INIT_SCRIPT = `
(function(){
  try {
    var t = localStorage.getItem('offershield-theme');
    if (t === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        suppressHydrationWarning
        className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100 font-sans selection:bg-sky-500/30 selection:text-sky-900 dark:selection:text-sky-100 cyber-grid"
      >
        <ThemeProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-8 pt-6 sm:px-6 lg:px-8">
            {children}
          </main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
