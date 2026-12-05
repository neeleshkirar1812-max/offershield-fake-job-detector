import type { BrandMatch } from "./types";

export interface BrandRecord {
  name: string;
  aliases: string[];
  officialDomains: string[];
  hrPolicyNote: string;
}

export const KNOWN_BRANDS: BrandRecord[] = [
  {
    name: "Tata Consultancy Services (TCS)",
    aliases: ["tcs", "tata consultancy", "tata consultancy services"],
    officialDomains: ["tcs.com", "nextstep.tcs.com", "ibegin.tcs.com"],
    hrPolicyNote:
      "TCS recruits exclusively via NextStep/iBegin portals and official @tcs.com addresses. TCS never charges any registration or security fee.",
  },
  {
    name: "Infosys",
    aliases: ["infosys", "infy", "infosys bpm", "infosys limited"],
    officialDomains: ["infosys.com", "infosysbpm.com", "edgeverve.com"],
    hrPolicyNote:
      "Infosys uses @infosys.com or @infosysbpm.com addresses and never demands refundable deposits or laptop charges.",
  },
  {
    name: "Wipro",
    aliases: ["wipro", "wipro limited", "wipro technologies"],
    officialDomains: ["wipro.com"],
    hrPolicyNote:
      "Wipro sends offer communications only from @wipro.com and Superset/official portals—never Gmail or WhatsApp.",
  },
  {
    name: "HCLTech",
    aliases: ["hcl", "hcltech", "hcl technologies"],
    officialDomains: ["hcltech.com", "hcl.com"],
    hrPolicyNote:
      "HCLTech official communications come strictly from @hcltech.com or @hcl.com.",
  },
  {
    name: "Tech Mahindra",
    aliases: ["tech mahindra", "techm", "techmahindra"],
    officialDomains: ["techmahindra.com"],
    hrPolicyNote:
      "Tech Mahindra explicitly warns candidates against fake offer letters demanding money via UPI or bank transfers.",
  },
  {
    name: "Accenture",
    aliases: ["accenture", "accenture india", "accenture solutions"],
    officialDomains: ["accenture.com"],
    hrPolicyNote:
      "Accenture official offers arrive via Workday and @accenture.com. No training or verification fee is ever collected.",
  },
  {
    name: "Cognizant",
    aliases: ["cognizant", "cts", "cognizant technology solutions"],
    officialDomains: ["cognizant.com"],
    hrPolicyNote:
      "Cognizant hires through Superset / official careers portals using @cognizant.com emails only.",
  },
  {
    name: "Capgemini",
    aliases: ["capgemini", "capgemini india"],
    officialDomains: ["capgemini.com"],
    hrPolicyNote:
      "Capgemini never requests registration, background check, or training deposits from freshers.",
  },
  {
    name: "IBM",
    aliases: ["ibm", "ibm india", "international business machines"],
    officialDomains: ["ibm.com"],
    hrPolicyNote:
      "IBM only uses @ibm.com or official IBM BrassRing/Workday career systems.",
  },
  {
    name: "Amazon",
    aliases: ["amazon", "amazon india", "amazon development centre", "aws"],
    officialDomains: ["amazon.com", "amazon.jobs", "amazon.in"],
    hrPolicyNote:
      "Amazon recruiting emails come from @amazon.com or @amazon.jobs—never @gmail.com or Telegram.",
  },
  {
    name: "Flipkart",
    aliases: ["flipkart", "flipkart internet"],
    officialDomains: ["flipkart.com", "flipkartcareers.com"],
    hrPolicyNote:
      "Flipkart warns job seekers against fake warehouse/data-entry offers asking for registration fees.",
  },
  {
    name: "Google",
    aliases: ["google", "google india", "alphabet"],
    officialDomains: ["google.com", "careers.google.com"],
    hrPolicyNote:
      "Google recruiters contact candidates only from @google.com and never charge application or onboarding fees.",
  },
  {
    name: "Microsoft",
    aliases: ["microsoft", "microsoft india"],
    officialDomains: ["microsoft.com", "careers.microsoft.com"],
    hrPolicyNote:
      "Microsoft interviews follow formal multi-stage processes via @microsoft.com and Microsoft Careers.",
  },
  {
    name: "Deloitte",
    aliases: ["deloitte", "deloitte usi", "deloitte india"],
    officialDomains: ["deloitte.com"],
    hrPolicyNote:
      "Deloitte India and USI send offer letters strictly via @deloitte.com.",
  },
  {
    name: "EY",
    aliases: ["ernst & young", "ernst and young", "ey india", "ey gds"],
    officialDomains: ["ey.com"],
    hrPolicyNote:
      "EY recruiting teams only correspond using @ey.com corporate addresses.",
  },
  {
    name: "PwC",
    aliases: ["pwc", "pricewaterhousecoopers"],
    officialDomains: ["pwc.com"],
    hrPolicyNote:
      "PwC communicates strictly from @pwc.com and never charges recruitment fees.",
  },
  {
    name: "KPMG",
    aliases: ["kpmg", "kpmg india"],
    officialDomains: ["kpmg.com"],
    hrPolicyNote:
      "KPMG official communications originate only from @kpmg.com domains.",
  },
  {
    name: "Reliance / Jio",
    aliases: ["reliance", "reliance jio", "jio", "reliance industries"],
    officialDomains: ["ril.com", "jio.com", "careers.jio.com"],
    hrPolicyNote:
      "Reliance and Jio publish notices warning against fake tower/back-office job offers charging processing fees.",
  },
  {
    name: "Larsen & Toubro (L&T)",
    aliases: ["larsen & toubro", "larsen and toubro", "l&t", "ltimindtree", "l&t infotech"],
    officialDomains: ["larsentoubro.com", "ltimindtree.com"],
    hrPolicyNote:
      "L&T and LTIMindtree never collect security deposits for campus or lateral hiring.",
  },
  {
    name: "HDFC Bank",
    aliases: ["hdfc", "hdfc bank"],
    officialDomains: ["hdfcbank.com"],
    hrPolicyNote:
      "HDFC Bank hires only via official careers pages and @hdfcbank.com emails.",
  },
  {
    name: "ICICI Bank",
    aliases: ["icici", "icici bank"],
    officialDomains: ["icicibank.com", "icicicareers.com"],
    hrPolicyNote:
      "ICICI Bank never collects registration fees for PO/clerical/sales roles.",
  },
  {
    name: "Paytm",
    aliases: ["paytm", "one97"],
    officialDomains: ["paytm.com", "one97.com"],
    hrPolicyNote:
      "Paytm recruiting emails use @paytm.com or @one97.com only.",
  },
  {
    name: "Swiggy",
    aliases: ["swiggy", "bundl technologies"],
    officialDomains: ["swiggy.in", "swiggy.com"],
    hrPolicyNote:
      "Swiggy corporate roles recruit via careers.swiggy.com and @swiggy.in.",
  },
  {
    name: "Zomato",
    aliases: ["zomato", "zomato limited"],
    officialDomains: ["zomato.com"],
    hrPolicyNote:
      "Zomato corporate recruiting uses @zomato.com—never third-party payment links.",
  },
  {
    name: "Oracle",
    aliases: ["oracle", "oracle india"],
    officialDomains: ["oracle.com"],
    hrPolicyNote:
      "Oracle official offer letters are dispatched via Oracle Taleo/Recruiting and @oracle.com.",
  },
  {
    name: "Cisco",
    aliases: ["cisco", "cisco systems"],
    officialDomains: ["cisco.com"],
    hrPolicyNote:
      "Cisco recruiters never conduct chat-only Telegram interviews or collect equipment fees.",
  },
  {
    name: "Salesforce",
    aliases: ["salesforce"],
    officialDomains: ["salesforce.com"],
    hrPolicyNote:
      "Salesforce communications originate from @salesforce.com.",
  },
  {
    name: "Adobe",
    aliases: ["adobe", "adobe systems"],
    officialDomains: ["adobe.com"],
    hrPolicyNote:
      "Adobe recruiters strictly use @adobe.com and Workday ATS.",
  },
  {
    name: "Goldman Sachs",
    aliases: ["goldman sachs"],
    officialDomains: ["gs.com", "goldmansachs.com"],
    hrPolicyNote:
      "Goldman Sachs only corresponds from @gs.com.",
  },
  {
    name: "JPMorgan Chase",
    aliases: ["jpmorgan", "jp morgan", "jpmorgan chase"],
    officialDomains: ["jpmorgan.com", "jpmchase.com", "chase.com"],
    hrPolicyNote:
      "JPMorgan Chase official recruiting uses @jpmorgan.com or @jpmchase.com.",
  },
];

export const FREE_WEBMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "yahoo.in",
  "ymail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "rediffmail.com",
  "proton.me",
  "protonmail.com",
  "aol.com",
  "icloud.com",
  "me.com",
  "gmx.com",
  "gmx.net",
  "yandex.com",
  "yandex.ru",
  "mail.com",
  "zohomail.in",
  "zohomail.com",
  "tutanota.com",
]);

export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "guerrillamail.com",
  "mailinator.com",
  "yopmail.com",
  "sharklasers.com",
  "throwawaymail.com",
  "trashmail.com",
  "getnada.com",
  "dispostable.com",
  "maildrop.cc",
]);

export const SUSPICIOUS_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
  "online",
  "site",
  "icu",
  "vip",
  "club",
  "work",
  "buzz",
  "rest",
  "shop",
  "store",
  "cam",
  "cfd",
  "sbs",
  "monster",
  "loan",
]);

export const TRUSTED_ATS_DOMAINS = [
  "greenhouse.io",
  "lever.co",
  "myworkdayjobs.com",
  "ashbyhq.com",
  "smartrecruiters.com",
  "icims.com",
  "taleo.net",
  "successfactors.com",
  "jobvite.com",
  "bamboohr.com",
  "rippling.com",
  "workable.com",
  "naukri.com",
  "linkedin.com",
  "indeed.com",
  "internshala.com",
  "wellfound.com",
  "instahyre.com",
  "joinsuperset.com",
];

export const URL_SHORTENER_DOMAINS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "rb.gy",
  "is.gd",
  "ow.ly",
  "shorturl.at",
  "rebrand.ly",
  "buff.ly",
  "tiny.cc",
  "shorte.st",
]);

export const FORM_PORTAL_DOMAINS = [
  "docs.google.com",
  "forms.gle",
  "forms.office.com",
  "typeform.com",
  "jotform.com",
  "airtable.com",
  "surveymonkey.com",
];

export function extractRegistrableDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/^\.+|\.+$/g, "");
  const parts = clean.split(".").filter(Boolean);
  if (parts.length <= 2) return clean;
  const secondLevelCountry = new Set(["co", "com", "org", "net", "gov", "edu", "ac"]);
  const last = parts[parts.length - 1];
  const secondLast = parts[parts.length - 2];
  if (last.length === 2 && secondLevelCountry.has(secondLast) && parts.length >= 3) {
    return parts.slice(-3).join(".");
  }
  return parts.slice(-2).join(".");
}

export function domainMatchesAllowed(domain: string, allowedList: string[]): boolean {
  const lower = domain.toLowerCase();
  return allowedList.some((allowed) => lower === allowed || lower.endsWith(`.${allowed}`));
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function findMentionedBrands(text: string, explicitCompany?: string | null): BrandRecord[] {
  const combined = `${explicitCompany || ""} ${text}`.toLowerCase();
  const matched: BrandRecord[] = [];

  for (const brand of KNOWN_BRANDS) {
    const hasMatch = brand.aliases.some((alias) => {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
      return regex.test(combined);
    });
    if (hasMatch) {
      matched.push(brand);
    }
  }
  return matched;
}

function normalizeHomoglyphs(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/5/g, "s")
    .replace(/rn/g, "m");
}

export function evaluateBrandDomainMatch(
  domain: string | null,
  mentionedBrands: BrandRecord[]
): BrandMatch | undefined {
  if (!domain) return undefined;
  const cleanDomain = domain.toLowerCase();
  const rootDomain = extractRegistrableDomain(cleanDomain);
  const isFree = FREE_WEBMAIL_DOMAINS.has(cleanDomain) || FREE_WEBMAIL_DOMAINS.has(rootDomain);

  // First check if domain itself is an official domain of any known brand
  for (const brand of KNOWN_BRANDS) {
    if (domainMatchesAllowed(cleanDomain, brand.officialDomains)) {
      return {
        brand: brand.name,
        officialDomains: brand.officialDomains,
        isVerifiedOfficial: true,
        isLookalike: false,
        isFreeWebmailSpoof: false,
        similarityScore: 1,
        hrPolicyNote: brand.hrPolicyNote,
      };
    }
  }

  // Next compare against any mentioned brand
  for (const brand of mentionedBrands) {
    if (isFree) {
      return {
        brand: brand.name,
        officialDomains: brand.officialDomains,
        isVerifiedOfficial: false,
        isLookalike: false,
        isFreeWebmailSpoof: true,
        similarityScore: 0,
        hrPolicyNote: brand.hrPolicyNote,
      };
    }

    const domainLabel = rootDomain.split(".")[0];
    const normalizedLabel = normalizeHomoglyphs(domainLabel);

    for (const official of brand.officialDomains) {
      const officialLabel = extractRegistrableDomain(official).split(".")[0];
      const containsBrand =
        normalizedLabel.includes(officialLabel) &&
        !domainMatchesAllowed(cleanDomain, brand.officialDomains);

      const dist = levenshteinDistance(normalizedLabel, officialLabel);
      const maxLen = Math.max(normalizedLabel.length, officialLabel.length, 1);
      const similarity = Number((1 - dist / maxLen).toFixed(2));

      if (containsBrand || (dist > 0 && dist <= 2) || similarity >= 0.72) {
        return {
          brand: brand.name,
          officialDomains: brand.officialDomains,
          isVerifiedOfficial: false,
          isLookalike: true,
          isFreeWebmailSpoof: false,
          similarityScore: containsBrand ? Math.max(similarity, 0.85) : similarity,
          hrPolicyNote: brand.hrPolicyNote,
        };
      }
    }

    // Even if domain looks completely unrelated (e.g., talent-desk-global.com claiming TCS),
    // flag mismatch if the brand is clearly claimed as direct employer
    return {
      brand: brand.name,
      officialDomains: brand.officialDomains,
      isVerifiedOfficial: false,
      isLookalike: false,
      isFreeWebmailSpoof: false,
      similarityScore: 0,
      hrPolicyNote: brand.hrPolicyNote,
    };
  }

  return undefined;
}
