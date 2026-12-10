import {
  DISPOSABLE_EMAIL_DOMAINS,
  domainMatchesAllowed,
  evaluateBrandDomainMatch,
  findMentionedBrands,
  FREE_WEBMAIL_DOMAINS,
  SUSPICIOUS_TLDS,
  TRUSTED_ATS_DOMAINS,
} from "./brands";
import { detectInputType, extractEntities, inferMetadata } from "./entities";
import { classifyJobTextProbability } from "./ml-classifier";
import {
  CATEGORY_CONFIG,
  hasNegationPrefix,
  PATTERN_RULES,
  POSITIVE_RULES,
} from "./rules";
import { assessSalaryRealism } from "./salary";
import type {
  AnalysisInput,
  AnalysisResult,
  CategoryKey,
  CategoryScore,
  DomainIntel,
  Finding,
  PositiveSignal,
  RiskLevel,
  UnwrappedLink,
} from "./types";

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function createFindingId(code: string, index: number): string {
  return `${code}_${index}`;
}

export function buildBaseDomainIntel(
  domain: string | null,
  mentionedBrands: ReturnType<typeof findMentionedBrands>
): DomainIntel {
  if (!domain) {
    return {
      domain: null,
      isFreeWebmail: false,
      isDisposable: false,
      isSuspiciousTld: false,
      isTrustedAts: false,
      mxRecords: [],
      hasMx: null,
      spfRecord: null,
      hasSpf: null,
      dmarcRecord: null,
      hasDmarc: null,
      domainCreatedAt: null,
      domainAgeDays: null,
      lookupStatus: "SKIPPED",
      notes: ["No domain or recruiter email was found to run DNS checks on."],
    };
  }

  const lower = domain.toLowerCase();
  const tld = lower.split(".").pop() || "";
  const isFreeWebmail = FREE_WEBMAIL_DOMAINS.has(lower);
  const isDisposable = DISPOSABLE_EMAIL_DOMAINS.has(lower);
  const isSuspiciousTld = SUSPICIOUS_TLDS.has(tld);
  const isTrustedAts = domainMatchesAllowed(lower, TRUSTED_ATS_DOMAINS);
  const officialBrandMatch = evaluateBrandDomainMatch(lower, mentionedBrands);

  const notes: string[] = [];
  if (isFreeWebmail) {
    notes.push(`${lower} is a public consumer webmail provider, not a corporate domain.`);
  }
  if (isDisposable) {
    notes.push(`${lower} is a temporary/disposable email domain.`);
  }
  if (isSuspiciousTld) {
    notes.push(`Top-level domain .${tld} is frequently abused in phishing/scam campaigns.`);
  }
  if (isTrustedAts) {
    notes.push(`${lower} matches a recognized Applicant Tracking System / job portal.`);
  }
  if (officialBrandMatch?.isVerifiedOfficial) {
    notes.push(`Matches verified official domain for ${officialBrandMatch.brand}.`);
  } else if (officialBrandMatch?.isLookalike) {
    notes.push(
      `Lookalike/typosquatted domain resembling ${officialBrandMatch.brand} (official: ${officialBrandMatch.officialDomains.join(", ")}).`
    );
  } else if (officialBrandMatch?.isFreeWebmailSpoof) {
    notes.push(
      `Claims ${officialBrandMatch.brand} while communicating via free webmail (${lower}).`
    );
  }

  return {
    domain: lower,
    isFreeWebmail,
    isDisposable,
    isSuspiciousTld,
    isTrustedAts,
    officialBrandMatch,
    mxRecords: [],
    hasMx: null,
    spfRecord: null,
    hasSpf: null,
    dmarcRecord: null,
    hasDmarc: null,
    domainCreatedAt: null,
    domainAgeDays: null,
    lookupStatus: "SKIPPED",
    notes,
  };
}

function getRiskLevel(score: number): RiskLevel {
  if (score >= 75) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "MODERATE";
  return "LOW";
}

function buildRecommendations(
  riskLevel: RiskLevel,
  findings: Finding[],
  domainIntel: DomainIntel,
  resolvedCompany: string | null
): { en: string[]; hi: string[] } {
  const en: string[] = [];
  const hi: string[] = [];
  const codes = new Set(findings.map((f) => f.ruleCode));

  if (
    codes.has("PAY_REG_FEE") ||
    codes.has("PAY_REFUNDABLE_DEPOSIT") ||
    codes.has("PAY_LAPTOP_TRAINING_BGV") ||
    codes.has("PAY_UPI_CRYPTO_CHANNEL") ||
    codes.has("PAY_OBFUSCATED_FEE")
  ) {
    en.push(
      "STOP & DO NOT PAY: No genuine company charges registration, laptop deposit, BGV, or onboarding fees."
    );
    hi.push(
      "RUK JAYEIN — EK BHI RUPAYA MAT DEIN: Asli companies registration, laptop deposit, BGV ya joining ke liye kabhi fees nahi leti."
    );
  }

  if (domainIntel.officialBrandMatch && !domainIntel.officialBrandMatch.isVerifiedOfficial) {
    en.push(
      `Verify directly on ${domainIntel.officialBrandMatch.brand}'s official careers domain (${domainIntel.officialBrandMatch.officialDomains.join(" / ")}) before sharing documents.`
    );
    hi.push(
      `Koi bhi document bhejne se pehle ${domainIntel.officialBrandMatch.brand} ke official domain (${domainIntel.officialBrandMatch.officialDomains.join(" / ")}) par jaakar khud verify karein.`
    );
  } else if (resolvedCompany) {
    en.push(
      `Search "${resolvedCompany} official careers portal" independently and confirm whether this requisition ID or recruiter exists.`
    );
    hi.push(
      `Google par "${resolvedCompany} official careers portal" search karein aur check karein ki yeh job ID aur recruiter asli hai ya nahi.`
    );
  }

  if (codes.has("OFF_MESSAGING_APP")) {
    en.push(
      "Refuse WhatsApp/Telegram-only onboarding; insist on an official corporate email thread and scheduled video interview."
    );
    hi.push(
      "Sirf WhatsApp/Telegram par hone wale interview aur offer ko reject karein — official corporate email aur video call ki maang karein."
    );
  }

  if (codes.has("DOC_SENSITIVE_PII_PREJOIN")) {
    en.push(
      "Do NOT send Aadhaar, PAN, bank passbook, OTP, or cancelled cheque copies over email/chat."
    );
    hi.push(
      "Verified interview aur official HR portal ke bina Aadhaar, PAN, bank passbook ya OTP kisi ko bhi na bhejein."
    );
  }

  if (riskLevel === "CRITICAL" || riskLevel === "HIGH") {
    en.push(
      "If you already paid or shared IDs, contact your bank immediately, call Cybercrime Helpline 1930 (India) or report at cybercrime.gov.in / reportfraud.ftc.gov."
    );
    hi.push(
      "Agar aapne paise transfer kar diye hain ya ID bhej di hai, toh turant apne bank ko call karein, Cybercrime Helpline 1930 par call karein aur cybercrime.gov.in par complaint darj karein."
    );
  } else if (riskLevel === "MODERATE") {
    en.push(
      "Proceed cautiously: request a live video call with the hiring manager and verify the recruiter on LinkedIn before proceeding."
    );
    hi.push(
      "Savdhani rakhein: aage badhne se pehle hiring manager ke saath live video interview aur LinkedIn profile verify karein."
    );
  } else {
    en.push(
      "No major scam indicators found, but always double-check that the sender domain exactly matches the employer's official site."
    );
    hi.push(
      "Koi bada scam sanket nahi mila, fir bhi sender email ka domain company ki official website se milakar verify zaroor karein."
    );
  }

  return { en, hi };
}

function buildSafeReplyTemplate(
  riskLevel: RiskLevel,
  resolvedCompany: string | null,
  findings: Finding[]
): string {
  const company = resolvedCompany || "your organization";
  const hasFee = findings.some((f) => f.category === "payment_demand");

  if (hasFee || riskLevel === "CRITICAL") {
    return `Subject: Verification Required — Offer / Recruitment Process\n\nHello,\n\nI noticed a request for an upfront fee/deposit in connection with this opportunity at ${company}. Per standard corporate hiring policies, legitimate employers do not collect registration, training, or verification payments from candidates.\n\nPlease provide your official corporate email address and confirm this offer through ${company}'s official careers portal without any payment requirement. Otherwise, I will not be proceeding.\n\nRegards,\n[Your Name]`;
  }

  return `Subject: Verification Request Before Sharing Documents\n\nHello,\n\nThank you for reaching out regarding the position at ${company}. Before I share personal identification or proceed further, could you please share:\n1. An email confirmation from an official ${company} corporate domain\n2. The official job requisition ID on ${company}'s careers portal\n3. A scheduled video interview invite with the hiring team\n\nThank you for understanding.\n\nBest regards,\n[Your Name]`;
}

export function analyzeTextSync(
  input: AnalysisInput,
  liveDomainIntel?: Partial<DomainIntel>,
  unwrappedLinks: UnwrappedLink[] = []
): AnalysisResult {
  const text = input.text.trim();
  const detectedInputType = detectInputType(text, input.inputType);
  const entities = extractEntities(text, {
    recruiterEmail: input.recruiterEmail,
    sourceUrl: input.sourceUrl,
    claimedCompany: input.claimedCompany,
  });

  // Include any unwrapped destination domains in entity intelligence
  for (const link of unwrappedLinks) {
    if (link.finalDomain && !entities.domains.includes(link.finalDomain)) {
      entities.domains.push(link.finalDomain);
    }
  }

  const metadata = inferMetadata(text, entities, {
    claimedCompany: input.claimedCompany,
    recruiterEmail: input.recruiterEmail,
    jobTitle: input.jobTitle,
    offeredSalary: input.offeredSalary,
  });

  const mentionedBrands = findMentionedBrands(text, metadata.resolvedCompany);
  const baseIntel = buildBaseDomainIntel(metadata.resolvedDomain, mentionedBrands);
  const domainIntel: DomainIntel = {
    ...baseIntel,
    ...liveDomainIntel,
    notes: [...baseIntel.notes, ...(liveDomainIntel?.notes || [])],
  };

  const findings: Finding[] = [];
  let idx = 0;

  // 1. Pattern rules pass
  for (const rule of PATTERN_RULES) {
    if (rule.offerLetterOnly && detectedInputType !== "OFFER_LETTER") {
      continue;
    }

    for (const pattern of rule.patterns) {
      const globalFlags = pattern.flags.includes("g")
        ? pattern.flags
        : `${pattern.flags}g`;
      const regex = new RegExp(pattern.source, globalFlags);
      let match: RegExpExecArray | null;
      let ruleFired = false;

      while ((match = regex.exec(text)) !== null) {
        if (rule.respectNegation && hasNegationPrefix(text, match.index)) {
          continue;
        }
        findings.push({
          id: createFindingId(rule.code, idx++),
          ruleCode: rule.code,
          category: rule.category,
          severity: rule.severity,
          weight: rule.weight,
          title: rule.title,
          description: rule.description,
          advice: rule.advice,
          matchText: match[0],
          startIndex: match.index,
          endIndex: match.index + match[0].length,
        });
        ruleFired = true;
        break;
      }

      if (ruleFired) break;
    }
  }

  // 2. Salary Realism Math Evaluator
  const salaryAssessment = assessSalaryRealism(text, metadata.resolvedSalary);
  if (
    salaryAssessment?.isUnrealistic &&
    !findings.some((f) => f.ruleCode === "SAL_UNREALISTIC_WFH")
  ) {
    findings.push({
      id: createFindingId("SAL_MATH_OUTLIER", idx++),
      ruleCode: "SAL_MATH_OUTLIER",
      category: "salary_anomaly",
      severity: "HIGH",
      weight: 13,
      title: "Salary-to-requirement mismatch detected",
      description: salaryAssessment.summary,
      advice:
        "Compare the implied monthly/LPA salary against entry-level market ranges on AmbitionBox or Glassdoor.",
      matchText: metadata.resolvedSalary || undefined,
      ...locateSubstring(text, metadata.resolvedSalary || ""),
    });
  }

  // 3. Cross-Document Brand Contradiction (e.g. header says TCS, footer/email says Infosys)
  if (mentionedBrands.length >= 2) {
    const distinctBrandNames = mentionedBrands.map((b) => b.name);
    // Only flag contradiction in formal Offer Letter or Email where multiple employers shouldn't be mixed
    // unless one is merely an IT service/payment rail (e.g., Paytm/PhonePe shouldn't count as conflicting employer if mentioned as payment)
    const nonPaymentBrands = distinctBrandNames.filter(
      (b) => !["Paytm", "Google"].includes(b)
    );
    if (
      nonPaymentBrands.length >= 2 &&
      (detectedInputType === "OFFER_LETTER" || detectedInputType === "EMAIL")
    ) {
      findings.push({
        id: createFindingId("DOC_BRAND_CONTRADICTION", idx++),
        ruleCode: "DOC_BRAND_CONTRADICTION",
        category: "document_forensics",
        severity: "HIGH",
        weight: 16,
        title: `Conflicting employer names inside same document (${nonPaymentBrands.slice(0, 2).join(" vs ")})`,
        description:
          "Cloned fake offer templates frequently leave a different company's name inside the body or email address.",
        advice:
          "Inspect every header, footer, and contact domain carefully—genuine offer letters belong to a single legal entity.",
      });
    }
  }

  // 4. Unwrapped Shortened URL Brand / TLD Inspection
  for (const link of unwrappedLinks) {
    const destMatch = evaluateBrandDomainMatch(link.finalDomain, mentionedBrands);
    const destTld = link.finalDomain.split(".").pop()?.toLowerCase() || "";
    if (destMatch?.isLookalike || SUSPICIOUS_TLDS.has(destTld)) {
      findings.push({
        id: createFindingId("OFF_UNWRAPPED_PHISHING_URL", idx++),
        ruleCode: "OFF_UNWRAPPED_PHISHING_URL",
        category: "identity_spoofing",
        severity: "CRITICAL",
        weight: 22,
        title: `Shortened link redirects to suspicious domain (${link.finalDomain})`,
        description: `${link.shortUrl} resolves to ${link.finalUrl} (${link.hops} hop${link.hops > 1 ? "s" : ""}), which mimics or uses a high-risk domain.`,
        advice: "Never click shortened links redirecting to unofficial domains.",
        matchText: link.shortUrl,
        ...locateSubstring(text, link.shortUrl),
      });
      break;
    }
  }

  // 5. Identity & Domain Forensics rules
  const emailHeaders = entities.emailHeaders;
  if (domainIntel.isDisposable && domainIntel.domain) {
    findings.push({
      id: createFindingId("ID_DISPOSABLE_DOMAIN", idx++),
      ruleCode: "ID_DISPOSABLE_DOMAIN",
      category: "identity_spoofing",
      severity: "CRITICAL",
      weight: 28,
      title: `Disposable/temporary email domain (${domainIntel.domain})`,
      description:
        "No legitimate recruiter operates from a temporary throwaway email service.",
      advice: "Treat this communication as fraudulent immediately.",
      matchText: metadata.resolvedEmail || domainIntel.domain,
      ...locateSubstring(text, metadata.resolvedEmail || domainIntel.domain),
    });
  } else if (domainIntel.officialBrandMatch?.isFreeWebmailSpoof && domainIntel.domain) {
    findings.push({
      id: createFindingId("ID_FREE_MAIL_BRAND_SPOOF", idx++),
      ruleCode: "ID_FREE_MAIL_BRAND_SPOOF",
      category: "identity_spoofing",
      severity: "CRITICAL",
      weight: 26,
      title: `${domainIntel.officialBrandMatch.brand} impersonation via free webmail (@${domainIntel.domain})`,
      description: `${domainIntel.officialBrandMatch.brand} only sends hiring emails from ${domainIntel.officialBrandMatch.officialDomains.join(", ")}—never from consumer webmail like @${domainIntel.domain}.`,
      advice: domainIntel.officialBrandMatch.hrPolicyNote,
      matchText: metadata.resolvedEmail || domainIntel.domain,
      ...locateSubstring(text, metadata.resolvedEmail || domainIntel.domain),
    });
  } else if (domainIntel.isFreeWebmail && domainIntel.domain) {
    const isFormalDoc =
      detectedInputType === "OFFER_LETTER" || detectedInputType === "EMAIL";
    findings.push({
      id: createFindingId("ID_FREE_WEBMAIL", idx++),
      ruleCode: "ID_FREE_WEBMAIL",
      category: "identity_spoofing",
      severity: isFormalDoc ? "HIGH" : "MEDIUM",
      weight: isFormalDoc ? 18 : 11,
      title: `Recruiter using free public webmail (@${domainIntel.domain})`,
      description:
        "Issuing job offers or formal recruitment emails from a free Gmail/Yahoo/Outlook account instead of a corporate domain is a common scam indicator.",
      advice:
        "Ask the recruiter to reply from a verified company domain email matching the employer's website.",
      matchText: metadata.resolvedEmail || domainIntel.domain,
      ...locateSubstring(text, metadata.resolvedEmail || domainIntel.domain),
    });
  }

  if (domainIntel.officialBrandMatch?.isLookalike && domainIntel.domain) {
    findings.push({
      id: createFindingId("ID_LOOKALIKE_DOMAIN", idx++),
      ruleCode: "ID_LOOKALIKE_DOMAIN",
      category: "identity_spoofing",
      severity: "CRITICAL",
      weight: 30,
      title: `Lookalike/typosquatted domain impersonating ${domainIntel.officialBrandMatch.brand}`,
      description: `The domain "${domainIntel.domain}" mimics ${domainIntel.officialBrandMatch.brand} but does not match its official domains (${domainIntel.officialBrandMatch.officialDomains.join(", ")}).`,
      advice: domainIntel.officialBrandMatch.hrPolicyNote,
      matchText: domainIntel.domain,
      ...locateSubstring(text, domainIntel.domain),
    });
  } else if (
    domainIntel.officialBrandMatch &&
    !domainIntel.officialBrandMatch.isVerifiedOfficial &&
    !domainIntel.officialBrandMatch.isFreeWebmailSpoof &&
    !domainIntel.isTrustedAts &&
    domainIntel.domain
  ) {
    findings.push({
      id: createFindingId("ID_DOMAIN_BRAND_MISMATCH", idx++),
      ruleCode: "ID_DOMAIN_BRAND_MISMATCH",
      category: "identity_spoofing",
      severity: "HIGH",
      weight: 18,
      title: `Domain mismatch with claimed employer (${domainIntel.officialBrandMatch.brand})`,
      description: `Text claims ${domainIntel.officialBrandMatch.brand}, but contact domain "${domainIntel.domain}" is not an official ${domainIntel.officialBrandMatch.brand} domain.`,
      advice: domainIntel.officialBrandMatch.hrPolicyNote,
      matchText: domainIntel.domain,
      ...locateSubstring(text, domainIntel.domain),
    });
  }

  if (domainIntel.isSuspiciousTld && domainIntel.domain) {
    findings.push({
      id: createFindingId("ID_SUSPICIOUS_TLD", idx++),
      ruleCode: "ID_SUSPICIOUS_TLD",
      category: "identity_spoofing",
      severity: "HIGH",
      weight: 14,
      title: `High-risk domain extension (${domainIntel.domain})`,
      description:
        "Domains ending in .xyz, .top, .click, .online, or .icu are cheap disposable extensions disproportionately used for fake job portals.",
      advice: "Verify the company's real corporate website before clicking links or replying.",
      matchText: domainIntel.domain,
      ...locateSubstring(text, domainIntel.domain),
    });
  }

  // Email header spoofing signals
  if (emailHeaders?.replyToMismatch) {
    findings.push({
      id: createFindingId("HDR_REPLY_TO_MISMATCH", idx++),
      ruleCode: "HDR_REPLY_TO_MISMATCH",
      category: "identity_spoofing",
      severity: "CRITICAL",
      weight: 22,
      title: `Email Reply-To domain mismatch (${emailHeaders.fromDomain} → ${emailHeaders.replyToDomain})`,
      description:
        "The visible From header differs from the Reply-To address, redirecting your replies to an attacker-controlled inbox.",
      advice: "Do not reply to this email; inspect full headers and contact the company directly.",
      matchText: emailHeaders.replyTo,
      ...locateSubstring(text, emailHeaders.replyTo || ""),
    });
  }

  if (emailHeaders?.authFailure) {
    findings.push({
      id: createFindingId("HDR_AUTH_FAIL", idx++),
      ruleCode: "HDR_AUTH_FAIL",
      category: "identity_spoofing",
      severity: "CRITICAL",
      weight: 24,
      title: "Email failed SPF / DKIM / DMARC authentication",
      description:
        "Mail server authentication headers indicate the sender address may be forged or spoofed.",
      advice: "Treat the email as a spoofed phishing attempt.",
    });
  }

  if (emailHeaders?.displayNameSpoofedBrand) {
    findings.push({
      id: createFindingId("HDR_DISPLAY_NAME_SPOOF", idx++),
      ruleCode: "HDR_DISPLAY_NAME_SPOOF",
      category: "identity_spoofing",
      severity: "HIGH",
      weight: 18,
      title: `Display name spoofing "${emailHeaders.displayNameSpoofedBrand}"`,
      description:
        "The sender's display name impersonates a known employer while the actual email address belongs to an unrelated domain.",
      advice: "Always check the actual email address inside <...> rather than trusting the display name.",
      matchText: emailHeaders.from,
      ...locateSubstring(text, emailHeaders.from || ""),
    });
  }

  // Live DNS / RDAP domain intelligence penalties
  if (domainIntel.hasMx === false && !domainIntel.isFreeWebmail && domainIntel.domain) {
    findings.push({
      id: createFindingId("DNS_NO_MX", idx++),
      ruleCode: "DNS_NO_MX",
      category: "identity_spoofing",
      severity: "HIGH",
      weight: 15,
      title: `Domain ${domainIntel.domain} has no valid mail (MX) records`,
      description:
        "The recruiter's domain cannot legitimately receive corporate emails—a strong sign of a spoofed or non-existent domain.",
      advice: "Do not trust emails claiming to originate from a domain without MX records.",
    });
  }

  if (
    domainIntel.domainAgeDays !== null &&
    domainIntel.domainAgeDays < 90 &&
    !domainIntel.isFreeWebmail &&
    domainIntel.domain
  ) {
    findings.push({
      id: createFindingId("RDAP_NEW_DOMAIN", idx++),
      ruleCode: "RDAP_NEW_DOMAIN",
      category: "identity_spoofing",
      severity: "CRITICAL",
      weight: 22,
      title: `Newly registered domain (${domainIntel.domainAgeDays} days old)`,
      description: `The domain "${domainIntel.domain}" was registered very recently (${domainIntel.domainCreatedAt || "less than 90 days ago"}). Scammers spin up fresh domains to impersonate established firms.`,
      advice: "Established companies do not conduct hiring from domains created weeks ago.",
    });
  } else if (
    domainIntel.domainAgeDays !== null &&
    domainIntel.domainAgeDays < 270 &&
    !domainIntel.isFreeWebmail &&
    domainIntel.domain
  ) {
    findings.push({
      id: createFindingId("RDAP_YOUNG_DOMAIN", idx++),
      ruleCode: "RDAP_YOUNG_DOMAIN",
      category: "identity_spoofing",
      severity: "MEDIUM",
      weight: 10,
      title: `Relatively young domain (${domainIntel.domainAgeDays} days old)`,
      description: `Domain "${domainIntel.domain}" is less than 9 months old. Verify whether it belongs to an actual startup or an impersonator.`,
      advice: "Cross-verify company registration (CIN/LinkedIn/official website) before proceeding.",
    });
  }

  // 6. Offer Letter structural checks
  if (detectedInputType === "OFFER_LETTER") {
    const hasOfficialIdentifiers =
      /\b(?:cin|gstin|gst\s+no|registered\s+office|llpin|corporate\s+identity|hr\s+manager|talent\s+acquisition|human\s+resources|authorized\s+signatory)\b/i.test(
        text
      );
    const hasRefNumber = /\b(?:ref(?:erence)?\s*(?:no|id|number|#)|emp(?:loyee)?\s*id|offer\s*(?:id|code|no))\b/i.test(
      text
    );

    if (!hasOfficialIdentifiers && text.length > 150) {
      findings.push({
        id: createFindingId("DOC_MISSING_CORPORATE_ID", idx++),
        ruleCode: "DOC_MISSING_CORPORATE_ID",
        category: "document_forensics",
        severity: "MEDIUM",
        weight: 8,
        title: "Missing corporate identity & registered address cues",
        description:
          "Formal offer letters typically include registered office address, CIN/entity registration, or a named HR signatory block.",
        advice: "Check the footer/letterhead for verifiable company registration details.",
      });
    }

    if (!hasRefNumber && text.length > 150) {
      findings.push({
        id: createFindingId("DOC_MISSING_REF_ID", idx++),
        ruleCode: "DOC_MISSING_REF_ID",
        category: "document_forensics",
        severity: "LOW",
        weight: 5,
        title: "Missing unique Offer / Reference ID",
        description:
          "Legitimate enterprise offer letters include an alphanumeric reference number that can be verified by HR.",
        advice: "Ask HR for the requisition/offer reference ID and verify it on the official candidate portal.",
      });
    }

    const exclamationCount = (text.match(/!/g) || []).length;
    if (exclamationCount >= 4) {
      findings.push({
        id: createFindingId("DOC_EXCESS_PUNCTUATION", idx++),
        ruleCode: "DOC_EXCESS_PUNCTUATION",
        category: "document_forensics",
        severity: "LOW",
        weight: 5,
        title: "Unprofessional tone / excessive exclamation marks",
        description:
          "Legal employment contracts use formal neutral language rather than promotional exclamation marks.",
        advice: "Compare the tone against official legal offer templates.",
      });
    }
  }

  // 7. Positive trust signals
  const positiveSignals: PositiveSignal[] = [];
  for (const pos of POSITIVE_RULES) {
    if (pos.patterns.some((p) => p.test(text))) {
      positiveSignals.push({
        id: pos.id,
        title: pos.title,
        description: pos.description,
        weight: pos.weight,
      });
    }
  }

  if (domainIntel.officialBrandMatch?.isVerifiedOfficial && domainIntel.domain) {
    positiveSignals.push({
      id: "POS_VERIFIED_BRAND_DOMAIN",
      title: `Verified corporate domain (${domainIntel.domain})`,
      description: `Matches official domain for ${domainIntel.officialBrandMatch.brand}.`,
      weight: 14,
    });
  } else if (domainIntel.isTrustedAts && domainIntel.domain) {
    positiveSignals.push({
      id: "POS_TRUSTED_ATS",
      title: `Recognized ATS / Career Platform (${domainIntel.domain})`,
      description: "Communication or application link uses an established enterprise recruiting platform.",
      weight: 10,
    });
  }

  if (domainIntel.hasMx && domainIntel.hasSpf && domainIntel.hasDmarc) {
    positiveSignals.push({
      id: "POS_DNS_HYGIENE",
      title: "Strong email security DNS (MX + SPF + DMARC)",
      description: `Domain ${domainIntel.domain} publishes full email anti-spoofing records.`,
      weight: 6,
    });
  }

  if (domainIntel.domainAgeDays !== null && domainIntel.domainAgeDays > 730) {
    positiveSignals.push({
      id: "POS_ESTABLISHED_DOMAIN",
      title: `Established domain (${Math.floor(domainIntel.domainAgeDays / 365)}+ years old)`,
      description: `Domain ${domainIntel.domain} has a multi-year registration history.`,
      weight: 6,
    });
  }

  // 8. Statistical ML Probability Classifier (0-15 pts when strong scam language detected)
  const mlProbability = classifyJobTextProbability(text);
  const mlPoints = mlProbability >= 0.65 ? Math.round((mlProbability - 0.5) * 30) : 0;

  // 9. Aggregate category scores & compute overall calibrated risk score
  const categorySums: Record<CategoryKey, { score: number; count: number }> = {
    payment_demand: { score: 0, count: 0 },
    identity_spoofing: { score: 0, count: 0 },
    off_platform: { score: 0, count: 0 },
    urgency_coercion: { score: 0, count: 0 },
    salary_anomaly: { score: 0, count: 0 },
    document_forensics: { score: 0, count: 0 },
    task_crypto_mule: { score: 0, count: 0 },
  };

  for (const f of findings) {
    categorySums[f.category].score += f.weight;
    categorySums[f.category].count += 1;
  }

  const categoryScores: CategoryScore[] = (
    Object.keys(CATEGORY_CONFIG) as CategoryKey[]
  ).map((key) => {
    const cfg = CATEGORY_CONFIG[key];
    const raw = categorySums[key].score;
    const capped = Math.min(raw, cfg.maxScore);
    return {
      key,
      label: cfg.label,
      score: capped,
      maxScore: cfg.maxScore,
      percentage: Math.round((capped / cfg.maxScore) * 100),
      findingsCount: categorySums[key].count,
    };
  });

  const totalRiskWeight = categoryScores.reduce((acc, c) => acc + c.score, 0);
  const totalPositiveWeight = Math.min(
    24,
    positiveSignals.reduce((acc, p) => acc + p.weight, 0)
  );

  // Only add ML lift if at least 1 rule fired OR text is strongly scammy without verified official safeguards
  const effectiveMlBoost =
    findings.length > 0 || positiveSignals.length === 0 ? mlPoints : 0;

  let rawScore = totalRiskWeight + effectiveMlBoost - totalPositiveWeight;

  const hasPaymentDemand = categorySums.payment_demand.count > 0;
  const hasTaskMule = categorySums.task_crypto_mule.count > 0;
  const hasBrandSpoof =
    Boolean(domainIntel.officialBrandMatch?.isFreeWebmailSpoof) ||
    Boolean(domainIntel.officialBrandMatch?.isLookalike) ||
    Boolean(emailHeaders?.replyToMismatch) ||
    Boolean(emailHeaders?.authFailure) ||
    findings.some((f) => f.ruleCode === "OFF_UNWRAPPED_PHISHING_URL");

  if (
    (hasPaymentDemand || hasTaskMule) &&
    (hasBrandSpoof ||
      categorySums.off_platform.count > 0 ||
      categorySums.urgency_coercion.count > 0 ||
      categorySums.salary_anomaly.count > 0)
  ) {
    rawScore = Math.max(rawScore, 86);
  } else if (hasPaymentDemand || hasTaskMule) {
    rawScore = Math.max(rawScore, 68);
  } else if (hasBrandSpoof) {
    rawScore = Math.max(rawScore, 62);
  }

  const riskScore = clamp(Math.round(rawScore), 0, 100);
  const riskLevel = getRiskLevel(riskScore);

  const confidence: "HIGH" | "MEDIUM" | "LOW" =
    text.length >= 250 || findings.length >= 2
      ? "HIGH"
      : text.length >= 80
      ? "MEDIUM"
      : "LOW";

  const verdictHeadline =
    riskLevel === "CRITICAL"
      ? "Critical Scam Risk — Do Not Pay or Share IDs"
      : riskLevel === "HIGH"
      ? "High Scam Risk — Multiple Fraud Patterns Detected"
      : riskLevel === "MODERATE"
      ? "Moderate Caution — Independent Verification Needed"
      : "Low Risk — No Major Scam Signals Detected";

  const topReasons = findings
    .slice()
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3)
    .map((f) => f.title.toLowerCase());

  const verdictSummary =
    findings.length === 0
      ? `Analyzed as ${detectedInputType.replace("_", " ").toLowerCase()}. No payment demands, spoofing patterns, or coercive tactics were detected, though you should always confirm the sender domain directly.`
      : `Analyzed as ${detectedInputType.replace("_", " ").toLowerCase()} with ${findings.length} forensic red flag${findings.length > 1 ? "s" : ""}, led by ${topReasons.join("; ")}.`;

  const suggestedTitleParts = [
    metadata.resolvedCompany || "Unverified Employer",
    metadata.resolvedJobTitle || detectedInputType.replace("_", " "),
  ];
  if (metadata.resolvedEmail) {
    suggestedTitleParts.push(metadata.resolvedEmail);
  }

  const recs = buildRecommendations(
    riskLevel,
    findings,
    domainIntel,
    metadata.resolvedCompany
  );

  return {
    riskScore,
    riskLevel,
    confidence,
    detectedInputType,
    verdictHeadline,
    verdictSummary,
    suggestedTitle: suggestedTitleParts.join(" — ").slice(0, 120),
    resolvedCompany: metadata.resolvedCompany,
    resolvedEmail: metadata.resolvedEmail,
    resolvedDomain: metadata.resolvedDomain,
    resolvedJobTitle: metadata.resolvedJobTitle,
    resolvedSalary: metadata.resolvedSalary,
    mlProbability,
    mlPoints: effectiveMlBoost,
    unwrappedLinks,
    salaryAssessment,
    categoryScores,
    findings: findings.sort((a, b) => b.weight - a.weight),
    positiveSignals,
    entities,
    domainIntel,
    recommendations: recs.en,
    recommendationsHi: recs.hi,
    safeReplyTemplate: buildSafeReplyTemplate(
      riskLevel,
      metadata.resolvedCompany,
      findings
    ),
    aiAudit: null,
  };
}

function locateSubstring(
  text: string,
  target: string
): { startIndex?: number; endIndex?: number } {
  if (!target) return {};
  const idx = text.toLowerCase().indexOf(target.toLowerCase());
  if (idx === -1) return {};
  return { startIndex: idx, endIndex: idx + target.length };
}
