import type { CategoryKey, Severity } from "./types";

export interface PatternRule {
  code: string;
  category: CategoryKey;
  severity: Severity;
  weight: number;
  title: string;
  description: string;
  advice: string;
  patterns: RegExp[];
  respectNegation?: boolean;
  offerLetterOnly?: boolean;
}

export interface PositivePatternRule {
  id: string;
  title: string;
  description: string;
  weight: number;
  patterns: RegExp[];
}

export const CATEGORY_CONFIG: Record<
  CategoryKey,
  { label: string; maxScore: number }
> = {
  payment_demand: { label: "Fee & Payment Coercion", maxScore: 45 },
  identity_spoofing: { label: "Identity & Domain Trust", maxScore: 30 },
  off_platform: { label: "Off-Platform & Process Risk", maxScore: 20 },
  urgency_coercion: { label: "Urgency & Pressure Tactics", maxScore: 15 },
  salary_anomaly: { label: "Unrealistic Pay & Claims", maxScore: 15 },
  document_forensics: { label: "Offer Letter Forensics", maxScore: 18 },
  task_crypto_mule: { label: "Task, Crypto & Mule Traps", maxScore: 30 },
};

const NEGATION_CONTEXT_REGEX =
  /(?:\b(?:no|not|never|zero|neither|nor|without|don'?t|doesn'?t|do\s+not|does\s+not|will\s+not|won'?t|cannot|can'?t|free\s+of|beware\s+of|report\s+any|strictly\s+prohibited|fake\s+calls?\s+asking|nahi|mat|kabhi\s+nahi)\b[^.!?\n]{0,55})$/i;

export function hasNegationPrefix(text: string, matchIndex: number): boolean {
  const windowStart = Math.max(0, matchIndex - 65);
  const prefix = text.slice(windowStart, matchIndex);
  const lastBoundary = Math.max(
    prefix.lastIndexOf("."),
    prefix.lastIndexOf("\n"),
    prefix.lastIndexOf("!")
  );
  const clausePrefix = lastBoundary >= 0 ? prefix.slice(lastBoundary + 1) : prefix;
  return NEGATION_CONTEXT_REGEX.test(clausePrefix);
}

export const PATTERN_RULES: PatternRule[] = [
  // 1. PAYMENT & REGISTRATION FEE DEMANDS (English + Hinglish)
  {
    code: "PAY_REG_FEE",
    category: "payment_demand",
    severity: "CRITICAL",
    weight: 38,
    title: "Upfront registration or processing fee demanded",
    description:
      "Legitimate employers never ask candidates to pay a registration, application, processing, or onboarding fee to receive a job or offer letter.",
    advice:
      "Do NOT pay any amount. Even small charges like ₹499–₹2,999 are the primary revenue model of fake recruitment rings.",
    respectNegation: true,
    patterns: [
      /\b(?:registration|onboarding|joining|offer\s+letter|appointment|enrollment|enrolment|portal|activation|file\s+opening|document\s+processing|application)\s+(?:fee|fees|charges?|amount|cost|payment)\b/i,
      /\b(?:pay|deposit|transfer|remit|send|bhejo|jama\s+karo|jama\s+karein)\b[^.!?\n]{0,45}\b(?:registration|processing|joining|onboarding)\s*(?:fee|charge|amount)?\b/i,
      /\b(?:mandatory|compulsory|nominal)\s+(?:fee|charge|charges|payment)\b/i,
      /\b(?:fees?\s+jama\s+(?:karo|karein)|paise\s+bhejo|paisa\s+bhejo|deposit\s+bhejo|charge\s+jama\s+karo)\b/i,
    ],
  },
  {
    code: "PAY_REFUNDABLE_DEPOSIT",
    category: "payment_demand",
    severity: "CRITICAL",
    weight: 35,
    title: "\"Refundable\" security deposit trap",
    description:
      "Scammers claim a security deposit is \"100% refundable with your first salary\" to lower suspicion before disappearing or inventing additional fees.",
    advice:
      "Never pay a refundable deposit—companies deduct legitimate statutory taxes from salary, never upfront from candidates.",
    respectNegation: true,
    patterns: [
      /\b(?:refundable|100%\s*refundable|fully\s*refundable|returnable)\s+(?:security\s+)?(?:deposit|fee|amount|charges?|caution\s+money)\b/i,
      /\bsecurity\s+(?:deposit|amount|fee|bond\s+money)\b[^.!?\n]{0,45}\b(?:pay|submit|transfer|required|mandatory|refund|first\s+salary|bhejo|jama)\b/i,
      /\b(?:refunded|reimbursed|returned|wapas\s+mil\s+jayega)\s+(?:in|with|along\s+with)?\s*(?:your\s+)?(?:first|1st)\s+(?:month\s+)?salary\b/i,
    ],
  },
  {
    code: "PAY_LAPTOP_TRAINING_BGV",
    category: "payment_demand",
    severity: "CRITICAL",
    weight: 34,
    title: "Upfront laptop, kit, training, or BGV charge",
    description:
      "Fake remote offers demand money for shipping a company laptop, buying mandatory training certifications, or clearing background verification (BGV) / ID card generation.",
    advice:
      "Real employers procure and ship equipment directly via internal IT or reimburse approved expenses after onboarding—never via candidate UPI transfers.",
    respectNegation: true,
    patterns: [
      /\b(?:laptop|macbook|equipment|system|it\s+asset|workstation|welcome\s+kit|kit|uniform|id\s+card|gate\s+pass)\s+(?:security\s+)?(?:deposit|fee|charges?|courier\s+charge|shipping\s+fee|insurance)\b/i,
      /\b(?:background\s+verification|bgv|police\s+verification|document\s+verification|kyc\s+verification|medical\s+test|skill\s+assessment|certification)\s+(?:fee|fees|charge|charges|cost)\b/i,
      /\b(?:training|induction|boot\s*camp|certification)\s+(?:fee|fees|charges?|deposit)\b[^.!?\n]{0,45}\b(?:pay|before|mandatory|joining|confirm)\b/i,
      /\b(?:pay|transfer|bhejo|jama)\b[^.!?\n]{0,40}\b(?:for|towards)\s+(?:your\s+)?(?:laptop|welcome\s+kit|training|verification|id\s+card)\b/i,
    ],
  },
  {
    code: "PAY_UPI_CRYPTO_CHANNEL",
    category: "payment_demand",
    severity: "CRITICAL",
    weight: 32,
    title: "Personal UPI, QR code, wallet, or crypto payment request",
    description:
      "Asking candidates to scan a QR code or pay via personal UPI, Google Pay, PhonePe, Paytm, gift cards, or cryptocurrency is an unmistakable scam indicator.",
    advice:
      "Block the sender immediately and report the UPI ID to your payment app and cybercrime.gov.in / helpline 1930.",
    respectNegation: true,
    patterns: [
      /\b(?:pay|send|transfer|deposit|recharge|top\s*up|complete\s+payment|bhejo|karo)\b[^.!?\n]{0,55}\b(?:upi|gpay|google\s*pay|phonepe|paytm|qr\s*code|scan\s+(?:the\s+)?qr|gift\s*card|usdt|binance|crypto|bitcoin|zelle|cashapp|western\s+union)\b/i,
      /\b(?:upi\s*id|gpay\s*no|phonepe\s*no|paytm\s*number)\s*[:-]/i,
      /\b(?:send|share|bhejo)\s+(?:the\s+)?(?:payment\s+)?(?:screenshot|utr|transaction\s+id|receipt)\b/i,
      /\b(?:upi\s+karo|gpay\s+karo|phonepe\s+karo)\b/i,
    ],
  },
  {
    code: "PAY_OBFUSCATED_FEE",
    category: "payment_demand",
    severity: "HIGH",
    weight: 26,
    title: "Obfuscated fee or payment wording",
    description:
      "Text contains spaced or punctuated payment keywords (e.g. 'f.e.e', 'd.e.p.o.s.i.t', 'r.e.g.i.s.t.r.a.t.i.o.n') often used to evade spam filters.",
    advice:
      "Scammers deliberately insert dots or hyphens into fee words to bypass email spam blockers.",
    respectNegation: true,
    patterns: [
      /\br[.\s_-]e[.\s_-]g[.\s_-]i[.\s_-]s[.\s_-]t[.\s_-]r[.\s_-]a[.\s_-]t[.\s_-]i[.\s_-]o[.\s_-]n\b/i,
      /\bf[._-]e[._-]e\b/i,
      /\bs[.\s_-]e[.\s_-]c[.\s_-]u[.\s_-]r[.\s_-]i[.\s_-]t[.\s_-]y\s+d[.\s_-]e[.\s_-]p[.\s_-]o[.\s_-]s[.\s_-]i[.\s_-]t\b/i,
    ],
  },

  // 2. OFF-PLATFORM MESSAGING & UNPROFESSIONAL PROCESS
  {
    code: "OFF_MESSAGING_APP",
    category: "off_platform",
    severity: "HIGH",
    weight: 16,
    title: "Recruiting pushed to WhatsApp or Telegram",
    description:
      "Moving interviews or offer processing onto WhatsApp or Telegram lets scammers hide behind burner numbers and deleted chat histories.",
    advice:
      "Insist on official corporate email and verified video interview links (Zoom/Teams/Google Meet from a company calendar invite).",
    patterns: [
      /\b(?:contact|message|ping|text|reach\s+out|send\s+details|join|interview|hr\s+round|apply|reply|baat\s+karo|message\s+karo)\b[^.!?\n]{0,45}\b(?:on|via|through|pe|par)\s+(?:whatsapp|telegram)\b/i,
      /\b(?:whatsapp|telegram)\s*(?:no|number|id|link|channel|group|only)?\s*[:\-@]/i,
      /(?:t\.me|telegram\.me|wa\.me|chat\.whatsapp\.com)\/[a-zA-Z0-9_+.-]+/i,
    ],
  },
  {
    code: "OFF_NO_INTERVIEW",
    category: "off_platform",
    severity: "HIGH",
    weight: 18,
    title: "Offer without proper interview or instant selection",
    description:
      "Claiming direct selection without any live technical/HR interview, or interviewing solely over text chat, is a classic bait technique.",
    advice:
      "Genuine companies—even for fresher hiring—conduct verifiable interviews or proctored assessments before issuing offers.",
    respectNegation: true,
    patterns: [
      /\b(?:no\s+interview|without\s+(?:any\s+)?interview|direct\s+(?:selection|joining|offer|hiring)|100%\s+job\s+guarantee|guaranteed\s+placement|bina\s+interview|seedha\s+joining)\b/i,
      /\b(?:interview\s+(?:via|through|on)\s+(?:text|chat|telegram|whatsapp|google\s+form)|selected\s+directly\s+based\s+on\s+(?:your\s+)?resume)\b/i,
      /\b(?:instant\s+offer\s+letter|offer\s+letter\s+within\s+\d+\s*(?:mins?|minutes?|hours?))\b/i,
    ],
  },
  {
    code: "OFF_SHORTENED_URL",
    category: "off_platform",
    severity: "MEDIUM",
    weight: 10,
    title: "Shortened or masked application/payment link",
    description:
      "Shortened URLs (bit.ly, tinyurl, cutt.ly) obscure the true destination domain, hiding phishing pages or payment gateways.",
    advice:
      "Do not click masked links—navigate directly to the company's official careers page via a search engine.",
    patterns: [
      /https?:\/\/(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|is\.gd|shorturl\.at|rebrand\.ly|tiny\.cc)\/[^\s]+/i,
    ],
  },
  {
    code: "OFF_UNOFFICIAL_FORM",
    category: "off_platform",
    severity: "MEDIUM",
    weight: 11,
    title: "Unofficial form link collecting applicant data",
    description:
      "Using consumer Google Forms / Typeform links for purportedly enterprise hiring—especially alongside fee or ID requests—indicates an unverified operation.",
    advice:
      "Check whether the official company careers page links to that form before submitting any personal ID.",
    patterns: [
      /https?:\/\/(?:docs\.google\.com\/forms|forms\.gle|forms\.office\.com|typeform\.com|jotform\.com)\/[^\s]+/i,
    ],
  },

  // 3. URGENCY, PRESSURE & OVERCOMPENSATION
  {
    code: "URG_ARTIFICIAL_DEADLINE",
    category: "urgency_coercion",
    severity: "HIGH",
    weight: 13,
    title: "High-pressure payment or confirmation deadline",
    description:
      "Scammers manufacture artificial urgency ('pay within 2 hours', 'offer cancelled at 5 PM') so freshers act before consulting parents, mentors, or peers.",
    advice:
      "Real employers give candidates multiple business days to review offer terms and never threaten cancellation over instant payments.",
    patterns: [
      /\b(?:within|in\s+the\s+next)\s+\d+\s*(?:mins?|minutes?|hrs?|hours?)\b[^.!?\n]{0,55}\b(?:pay|deposit|confirm|submit|expire|cancel|forfeit|slot)\b/i,
      /\b(?:last\s+\d+\s+(?:slots?|seats?|vacancies)|last\s+seat|limited\s+seats?\s+remaining|offer\s+(?:expires?|valid\s+only)\s+today|before\s+\d+\s*(?:pm|am)\s+today)\b/i,
      /\b(?:aaj\s+hi\s+pay\s+karo|jaldi\s+jama\s+karo|seat\s+cancel\s+ho\s+jayegi)\b/i,
      /\b(?:failure\s+to\s+(?:pay|deposit|complete)|failing\s+which)\b[^.!?\n]{0,50}\b(?:cancel|revoke|allotted\s+to\s+next|terminate)\b/i,
    ],
  },
  {
    code: "URG_OVERCOMPENSATING_TRUST",
    category: "urgency_coercion",
    severity: "MEDIUM",
    weight: 10,
    title: "Suspicious \"100% genuine / government approved\" claims",
    description:
      "Fraudulent job posts often overcompensate by proclaiming '100% genuine', 'ISO certified', or 'MCA/Govt approved zero-scam offer' to manipulate nervous candidates.",
    advice:
      "Legitimate corporations prove authenticity through verified domains and formal onboarding—not slogans claiming to be '100% real'.",
    patterns: [
      /\b(?:100%\s*(?:genuine|real|trusted|authentic|legit|legal|verified)|govt\.?\s*approved\s+work\s+from\s+home|scam\s*free\s+job)\b/i,
    ],
  },

  // 4. UNREALISTIC COMPENSATION & TOO-GOOD-TO-BE-TRUE CLAIMS
  {
    code: "SAL_UNREALISTIC_WFH",
    category: "salary_anomaly",
    severity: "HIGH",
    weight: 14,
    title: "Unrealistic part-time / work-from-home income promise",
    description:
      "Promising ₹3,000–₹15,000 daily or ₹40,000+ weekly for simple typing, copy-paste, or mobile tasks is a classic trap targeting students and freshers.",
    advice:
      "Compare the offered hourly/monthly rate against genuine entry-level market benchmarks on AmbitionBox, Glassdoor, or Levels.fyi.",
    patterns: [
      /\b(?:earn|income|salary|make|kamao|kamaye)\b[^.!?\n]{0,35}(?:₹|rs\.?|inr|\$)\s*(?:\d[\d,]*)\s*(?:[-–to]+\s*(?:₹|rs\.?|inr|\$)?\s*\d[\d,]*)?\s*(?:per\s+(?:day|week|hour)|\/(?:day|week|hr)|daily|weekly|rozana)\b/i,
      /\b(?:data\s+entry|copy\s+paste|form\s+filling|typing\s+job|ad\s+posting|sms\s+sending|ghar\s+baithe)\b[^.!?\n]{0,65}(?:work\s+from\s+home|mobile\s+phone|mobile\s+se\s+kaam|no\s+experience|daily\s+payout|weekly\s+payment)\b/i,
      /\b(?:1\s*[-–]\s*2|two)\s+hours?\s+(?:daily|a\s+day)\b[^.!?\n]{0,45}\b(?:earn|kamao|₹|rs\.?|inr|\$)\b/i,
    ],
  },
  {
    code: "SAL_NO_SKILL_HIGH_CTC",
    category: "salary_anomaly",
    severity: "MEDIUM",
    weight: 11,
    title: "High salary promised with \"no skills / no experience\" needed",
    description:
      "Bait listings combine high fresher compensation with claims like 'no qualification required, anyone can earn' to attract mass victims.",
    advice:
      "Genuine high-paying fresher roles require specific technical, analytical, or communication assessments.",
    patterns: [
      /\b(?:no\s+(?:skills?|experience|degree|coding|qualification)\s+required|anyone\s+can\s+(?:apply|earn)|housewives?\s*,?\s*students?\s*,?\s*freshers?|10th\s+pass|12th\s+pass)\b/i,
    ],
  },

  // 5. OFFER LETTER & DOCUMENT FORENSICS
  {
    code: "DOC_SENSITIVE_PII_PREJOIN",
    category: "document_forensics",
    severity: "HIGH",
    weight: 15,
    title: "Aggressive sensitive ID or banking demand upfront",
    description:
      "Requesting bank passbook copies, ATM/debit details, blank cheques, OTPs, or Aadhaar/PAN before a verified interview or portal login exposes candidates to identity theft.",
    advice:
      "Only upload KYC documents inside an official password-protected company HR portal after verifying your offer directly with the employer.",
    patterns: [
      /\b(?:send|submit|share|attach|whatsapp|bhejo|dena)\b[^.!?\n]{0,55}\b(?:aadhaar|aadhar|pan\s*card|bank\s+passbook|bank\s+details|cancelled\s+cheque|blank\s+cheque|atm\s+pin|cvv|otp|debit\s+card|ssn)\b/i,
    ],
  },
  {
    code: "DOC_GENERIC_SALUTATION",
    category: "document_forensics",
    severity: "MEDIUM",
    weight: 8,
    title: "Generic salutation inside a formal offer letter",
    description:
      "Official offer letters address the candidate by full legal name; mass-generated scam PDFs frequently say 'Dear Candidate', 'Dear Fresher', or 'Dear Sir/Madam'.",
    advice:
      "Confirm whether the letter contains your exact full name, unique reference number, and matching role details.",
    offerLetterOnly: true,
    patterns: [
      /\bdear\s+(?:candidate|applicant|job\s+seeker|fresher|student|sir\s*\/?\s*madam)\b/i,
    ],
  },
  {
    code: "DOC_TEMPLATE_PLACEHOLDER",
    category: "document_forensics",
    severity: "MEDIUM",
    weight: 10,
    title: "Unfilled template placeholders or sloppy formatting",
    description:
      "Leftover template markers like [Insert Name], <Candidate>, or DD/MM/YYYY indicate a hastily cloned fake offer template.",
    advice:
      "Enterprise HR systems auto-populate legal templates cleanly and never ship raw bracketed placeholders.",
    patterns: [
      /\[(?:insert|candidate|company|date|name|salary|address)[^\]]{0,30}\]|<<[^>]{2,30}>>|\bDD\/MM\/YYYY\b/i,
    ],
  },
  {
    code: "DOC_SCAM_TYPOS",
    category: "document_forensics",
    severity: "LOW",
    weight: 6,
    title: "Frequent spelling typos typical of fake offer templates",
    description:
      "Detected spelling errors commonly found in cloned scam offer letters and phishing emails.",
    advice:
      "Genuine corporate HR templates are legally reviewed and rarely contain misspelled core words like 'salary', 'verification', or 'congratulations'.",
    patterns: [
      /\b(?:congratualtions|congradulations|salery|sallery|oppertunity|oportunity|interveiw|intreview|documnts|doccuments|verfication|varification|compnay|recieved|requried|immediatly|refunable|refndable|registartion|appointmnt|candiate)\b/i,
    ],
  },

  // 6. TASK / CRYPTO / MONEY MULE SCAMS
  {
    code: "TASK_PREPAID_CRYPTO_MULE",
    category: "task_crypto_mule",
    severity: "CRITICAL",
    weight: 28,
    title: "Prepaid task, review-rating, or money-mule scam pattern",
    description:
      "Modern Telegram/WhatsApp job scams pay small rewards for liking videos or reviewing hotels, then demand 'prepaid merchant tasks', USDT top-ups, or ask you to receive & forward funds (money laundering).",
    advice:
      "Stop immediately! Prepaid task scams escalate rapidly into tens of thousands in losses, and forwarding money makes you liable as a money mule.",
    patterns: [
      /\b(?:like\s+and\s+subscribe|youtube\s+(?:video|channel)\s+like|google\s+maps?\s+review|hotel\s+rating\s+task|order\s+grabbing|merchant\s+task|prepaid\s+task|vip\s+task)\b/i,
      /\b(?:receive\s+(?:company\s+)?funds?\s+(?:in|into)\s+your\s+(?:personal\s+)?(?:bank\s+)?account|transfer\s+commission|crypto\s+arbitrage|usdt\s+recharge)\b/i,
    ],
  },
];

export const POSITIVE_RULES: PositivePatternRule[] = [
  {
    id: "POS_ANTI_SCAM_POLICY",
    title: "Explicit zero-fee recruitment disclaimer",
    description:
      "Document explicitly states that the employer does not charge any registration, interview, or security deposit fee.",
    weight: 8,
    patterns: [
      /\b(?:does\s+not|do\s+not|never)\s+charges?\s+(?:any\s+)?(?:fee|fees|registration|deposit|money|amount)\b/i,
      /\bno\s+(?:registration|application|processing)\s+fee(?:s)?\s+(?:at\s+any\s+stage|required|charged)\b/i,
    ],
  },
  {
    id: "POS_STRUCTURED_INTERVIEW",
    title: "Structured multi-round selection process",
    description:
      "Mentions technical rounds, coding assessment, panel interviews, or verifiable hiring stages.",
    weight: 6,
    patterns: [
      /\b(?:technical\s+(?:round|interview|assessment)|coding\s+(?:round|test)|system\s+design|panel\s+interview|hr\s+discussion|online\s+assessment)\b/i,
    ],
  },
  {
    id: "POS_FORMAL_CTC_BREAKDOWN",
    title: "Formal compensation & employment clauses",
    description:
      "Includes standard HR terms such as fixed/variable CTC components, probation period, notice period, or statutory PF/gratuity.",
    weight: 6,
    patterns: [
      /\b(?:basic\s+pay|hra|provident\s+fund|epf|gratuity|probation\s+period|notice\s+period|non-disclosure|confidentiality\s+clause|fixed\s+ctc)\b/i,
    ],
  },
];
