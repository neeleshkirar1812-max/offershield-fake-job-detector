import {
  extractRegistrableDomain,
  findMentionedBrands,
  FORM_PORTAL_DOMAINS,
  URL_SHORTENER_DOMAINS,
  domainMatchesAllowed,
} from "./brands";
import type {
  DetectedInputType,
  EmailHeaderIntel,
  ExtractedEntities,
  InputType,
} from "./types";

const EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
const URL_REGEX = /\bhttps?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
const DOMAIN_MENTION_REGEX =
  /\b(?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.(?:com|in|co\.in|org|net|io|xyz|top|click|online|site|icu|vip|club|work|ai|tech|jobs)\b/gi;
const PHONE_REGEX =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}\b/g;
const HANDLE_REGEX =
  /(?:https?:\/\/)?(?:t\.me|telegram\.me|wa\.me|chat\.whatsapp\.com)\/[a-zA-Z0-9_+.-]+|@[a-zA-Z][a-zA-Z0-9_]{3,30}\b/gi;
const UPI_REGEX =
  /\b[a-zA-Z0-9._-]{2,}@(?:okicici|oksbi|okhdfcbank|okaxis|ybl|ibl|axl|paytm|ptyes|ptaxis|upi|icici|sbi|hdfcbank|axisbank|kotak|federal|apl|fbl)\b/gi;
const AMOUNT_REGEX =
  /(?:₹|Rs\.?|INR|USD|\$|EUR|€|£)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:k|K|lakh|lakhs|LPA|cr|crore|rozana|rojana|har\s+roz|prati\s+din|mahine?|har\s+mahine|hafte|ghante?|saal|salana|per\s+(?:day|week|month|hour)|\/(?:day|week|month|hr|year|annum)))?|\b\d+(?:\.\d+)?\s?(?:LPA|lakhs?\s+per\s+annum)\b/gi;

const PAYMENT_RAIL_TERMS = [
  "upi",
  "gpay",
  "google pay",
  "phonepe",
  "paytm",
  "bhim",
  "razorpay",
  "cashfree",
  "imps",
  "neft",
  "rtgs",
  "qr code",
  "scan qr",
  "usdt",
  "binance",
  "crypto",
  "bitcoin",
  "gift card",
  "google play card",
  "apple gift card",
  "wire transfer",
  "western union",
  "cashapp",
  "zelle",
];

function unique<T>(items: T[]): T[] {
  return Array.from(new Set(items));
}

function getEmailDomain(email?: string): string | undefined {
  if (!email) return undefined;
  const parts = email.trim().toLowerCase().split("@");
  return parts.length === 2 ? parts[1].replace(/[>.,;:\s]+$/, "") : undefined;
}

function extractEmailFromHeaderLine(value?: string): string | undefined {
  if (!value) return undefined;
  const match = value.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0].toLowerCase() : undefined;
}

export function parseEmailHeaders(text: string): EmailHeaderIntel | undefined {
  const lines = text.split(/\r?\n/).slice(0, 80);
  const headers: Record<string, string> = {};
  let currentKey = "";

  for (const line of lines) {
    if (!line.trim()) {
      if (Object.keys(headers).length >= 2) break;
      continue;
    }
    const headerMatch = line.match(
      /^(From|To|Subject|Reply-To|Return-Path|Date|Received-SPF|DKIM-Signature|Authentication-Results|Message-ID|X-Originating-IP):\s*(.*)$/i
    );
    if (headerMatch) {
      currentKey = headerMatch[1].toLowerCase();
      headers[currentKey] = headerMatch[2].trim();
    } else if (/^\s+/.test(line) && currentKey) {
      headers[currentKey] = `${headers[currentKey]} ${line.trim()}`;
    }
  }

  if (!headers["from"] && !headers["reply-to"] && !headers["authentication-results"] && !headers["received-spf"]) {
    return undefined;
  }

  const fromEmail = extractEmailFromHeaderLine(headers["from"]);
  const replyToEmail = extractEmailFromHeaderLine(headers["reply-to"]);
  const returnPathEmail = extractEmailFromHeaderLine(headers["return-path"]);

  const fromDomain = getEmailDomain(fromEmail);
  const replyToDomain = getEmailDomain(replyToEmail);
  const returnPathDomain = getEmailDomain(returnPathEmail);

  const fromRoot = fromDomain ? extractRegistrableDomain(fromDomain) : undefined;
  const replyToRoot = replyToDomain ? extractRegistrableDomain(replyToDomain) : undefined;
  const returnPathRoot = returnPathDomain
    ? extractRegistrableDomain(returnPathDomain)
    : undefined;

  const replyToMismatch = Boolean(fromRoot && replyToRoot && fromRoot !== replyToRoot);
  const returnPathMismatch = Boolean(
    fromRoot && returnPathRoot && fromRoot !== returnPathRoot
  );

  const authResults = `${headers["authentication-results"] || ""} ${
    headers["received-spf"] || ""
  }`.toLowerCase();
  const authFailure =
    /\b(?:spf|dkim|dmarc)\s*=\s*(?:fail|softfail|permerror|temperror)\b/i.test(
      authResults
    ) || /\bdoes not designate\b/i.test(authResults);

  // Detect display-name brand mismatch, e.g. From: "TCS HR Team <scammer@gmail.com>"
  let displayNameSpoofedBrand: string | undefined;
  if (headers["from"] && fromDomain) {
    const displayName = headers["from"].replace(/<[^>]+>/g, "").trim();
    if (displayName) {
      const mentioned = findMentionedBrands(displayName);
      for (const brand of mentioned) {
        const matchesOfficial = brand.officialDomains.some(
          (d) => fromDomain === d || fromDomain.endsWith(`.${d}`)
        );
        if (!matchesOfficial) {
          displayNameSpoofedBrand = brand.name;
          break;
        }
      }
    }
  }

  return {
    from: headers["from"],
    replyTo: headers["reply-to"],
    returnPath: headers["return-path"],
    subject: headers["subject"],
    spf: headers["received-spf"],
    dkim: headers["dkim-signature"] ? "Present" : undefined,
    dmarc: authResults.includes("dmarc=")
      ? authResults.match(/dmarc=[a-z]+/i)?.[0]
      : undefined,
    fromDomain,
    replyToDomain,
    returnPathDomain,
    replyToMismatch,
    returnPathMismatch,
    displayNameSpoofedBrand,
    authFailure,
  };
}

export function extractEntities(
  text: string,
  extra?: { recruiterEmail?: string; sourceUrl?: string; claimedCompany?: string }
): ExtractedEntities {
  const emailHeaders = parseEmailHeaders(text);
  const upiMatches = unique((text.match(UPI_REGEX) || []).map((m) => m.toLowerCase()));
  const upiSet = new Set(upiMatches);

  const rawEmails = (text.match(EMAIL_REGEX) || []).map((e) => e.toLowerCase());
  if (extra?.recruiterEmail && EMAIL_REGEX.test(extra.recruiterEmail)) {
    rawEmails.unshift(extra.recruiterEmail.toLowerCase().trim());
  }
  const emails = unique(rawEmails.filter((e) => !upiSet.has(e)));

  const rawUrls = (text.match(URL_REGEX) || []).map((u) =>
    u.replace(/[),.;!?]+$/, "")
  );
  if (extra?.sourceUrl && /^https?:\/\//i.test(extra.sourceUrl.trim())) {
    rawUrls.unshift(extra.sourceUrl.trim());
  }
  const urls = unique(rawUrls);

  const shortenedUrls: string[] = [];
  const formUrls: string[] = [];
  const urlDomains: string[] = [];

  for (const url of urls) {
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
      urlDomains.push(host);
      if (URL_SHORTENER_DOMAINS.has(host)) {
        shortenedUrls.push(url);
      }
      if (domainMatchesAllowed(host, FORM_PORTAL_DOMAINS)) {
        formUrls.push(url);
      }
    } catch {
      // Ignore malformed URLs
    }
  }

  const emailDomains = emails
    .map((e) => e.split("@")[1])
    .filter(Boolean);

  const mentionedDomains = (text.match(DOMAIN_MENTION_REGEX) || [])
    .map((d) => d.toLowerCase().replace(/^www\./, ""))
    .filter((d) => !emails.some((e) => e.endsWith(`@${d}`)));

  const domains = unique([...emailDomains, ...urlDomains, ...mentionedDomains]);

  const rawPhones = (text.match(PHONE_REGEX) || [])
    .map((p) => p.trim())
    .filter((p) => {
      const digits = p.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 13;
    });
  const phones = unique(rawPhones);

  const rawHandles = (text.match(HANDLE_REGEX) || []).filter((h) => {
    if (!h.startsWith("@")) return true;
    // Exclude email domains caught as @handle
    const idx = text.indexOf(h);
    if (idx > 0 && /[a-zA-Z0-9._%+-]/.test(text[idx - 1])) return false;
    return !upiSet.has(`x${h.toLowerCase()}`);
  });
  const messagingHandles = unique(rawHandles);

  const amounts = unique(
    (text.match(AMOUNT_REGEX) || []).map((a) => a.trim().replace(/\s+/g, " "))
  );

  const lower = text.toLowerCase();
  const paymentRails = PAYMENT_RAIL_TERMS.filter((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(lower);
  });

  const mentionedCompanies = findMentionedBrands(text, extra?.claimedCompany).map(
    (b) => b.name
  );

  return {
    emails,
    domains,
    urls,
    shortenedUrls,
    formUrls,
    phones,
    messagingHandles,
    upiIds: upiMatches,
    amounts,
    paymentRails,
    mentionedCompanies,
    emailHeaders,
  };
}

export function detectInputType(text: string, requested?: InputType): DetectedInputType {
  if (requested && requested !== "AUTO") return requested;
  const lower = text.toLowerCase();

  const headerSignals =
    /^(from|reply-to|return-path|subject|received-spf):/im.test(text);
  const offerLetterSignals =
    /\b(offer\s+letter|letter\s+of\s+(?:intent|appointment|offer)|pleased\s+to\s+offer\s+you|date\s+of\s+joining|joining\s+letter|ref(?:erence)?\s*(?:no|id|#)|ctc|annual\s+compensation|probation\s+period|authorized\s+signatory|terms\s+of\s+employment)\b/i.test(
      lower
    );
  const emailSignals =
    /\b(dear\s+(?:candidate|applicant|job\s+seeker|sir|madam)|greetings\s+from|warm\s+regards|regards,|sincerely,|subject:|shortlisted\s+for\s+(?:the\s+)?interview)\b/i.test(
      lower
    );
  const profileSignals =
    /\b(hr\s+recruiter|talent\s+acquisition\s+specialist|dm\s+me|ping\s+me\s+on|whatsapp\s+me|telegram\s+id|recruiter\s+bio|connections|followers)\b/i.test(
      lower
    );

  if (offerLetterSignals) return "OFFER_LETTER";
  if (headerSignals || emailSignals) return "EMAIL";
  if (profileSignals && text.length < 900) return "RECRUITER_PROFILE";
  return "JOB_POST";
}

export function inferMetadata(
  text: string,
  entities: ExtractedEntities,
  overrides?: {
    claimedCompany?: string;
    recruiterEmail?: string;
    jobTitle?: string;
    offeredSalary?: string;
  }
) {
  const resolvedEmail =
    overrides?.recruiterEmail?.trim().toLowerCase() ||
    entities.emailHeaders?.replyTo?.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)?.[0]?.toLowerCase() ||
    entities.emails[0] ||
    null;

  const resolvedDomain = resolvedEmail
    ? resolvedEmail.split("@")[1]
    : entities.domains[0] || null;

  let resolvedCompany = overrides?.claimedCompany?.trim() || null;
  if (!resolvedCompany && entities.mentionedCompanies.length > 0) {
    resolvedCompany = entities.mentionedCompanies[0];
  }
  if (!resolvedCompany) {
    const companyMatch = text.match(
      /\b(?:at|from|with|company(?:\s+name)?\s*:|welcome\s+to)\s+([A-Z][A-Za-z0-9&.,' -]{2,36}(?:Pvt\.?\s*Ltd\.?|Ltd\.?|Inc\.?|LLC|Technologies|Solutions|Systems|Services|Labs|Corp\.?)?)/
    );
    if (companyMatch?.[1]) {
      resolvedCompany = companyMatch[1].trim().replace(/[.,;]+$/, "");
    }
  }

  let resolvedJobTitle = overrides?.jobTitle?.trim() || null;
  if (!resolvedJobTitle) {
    const roleMatch = text.match(
      /(?:position|role|designation|job\s+title|post\s+of|hiring\s+for|offer\s+for(?:\s+the\s+role\s+of)?)\s*[:-]?\s*([A-Z][A-Za-z0-9 /&-]{2,45})/i
    );
    if (roleMatch?.[1]) {
      resolvedJobTitle = roleMatch[1].split(/[\r\n.,;]/)[0].trim();
    }
  }

  const resolvedSalary =
    overrides?.offeredSalary?.trim() || entities.amounts[0] || null;

  return {
    resolvedCompany,
    resolvedEmail,
    resolvedDomain,
    resolvedJobTitle,
    resolvedSalary,
  };
}
