export type InputType =
  | "AUTO"
  | "JOB_POST"
  | "EMAIL"
  | "OFFER_LETTER"
  | "RECRUITER_PROFILE";

export type DetectedInputType = Exclude<InputType, "AUTO">;

export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";

export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type CategoryKey =
  | "payment_demand"
  | "identity_spoofing"
  | "off_platform"
  | "urgency_coercion"
  | "salary_anomaly"
  | "document_forensics"
  | "task_crypto_mule";

export interface Finding {
  id: string;
  ruleCode: string;
  category: CategoryKey;
  severity: Severity;
  weight: number;
  title: string;
  description: string;
  advice: string;
  matchText?: string;
  startIndex?: number;
  endIndex?: number;
}

export interface PositiveSignal {
  id: string;
  title: string;
  description: string;
  weight: number;
}

export interface EmailHeaderIntel {
  from?: string;
  replyTo?: string;
  returnPath?: string;
  subject?: string;
  spf?: string;
  dkim?: string;
  dmarc?: string;
  fromDomain?: string;
  replyToDomain?: string;
  returnPathDomain?: string;
  replyToMismatch: boolean;
  returnPathMismatch: boolean;
  displayNameSpoofedBrand?: string;
  authFailure: boolean;
}

export interface UnwrappedLink {
  shortUrl: string;
  finalUrl: string;
  finalDomain: string;
  hops: number;
}

export interface SalaryAssessment {
  parsedAnnualInr: number | null;
  parsedMonthlyInr: number | null;
  summary: string;
  isUnrealistic: boolean;
}

export interface ExtractedEntities {
  emails: string[];
  domains: string[];
  urls: string[];
  shortenedUrls: string[];
  formUrls: string[];
  phones: string[];
  messagingHandles: string[];
  upiIds: string[];
  amounts: string[];
  paymentRails: string[];
  mentionedCompanies: string[];
  emailHeaders?: EmailHeaderIntel;
}

export interface BrandMatch {
  brand: string;
  officialDomains: string[];
  isVerifiedOfficial: boolean;
  isLookalike: boolean;
  isFreeWebmailSpoof: boolean;
  similarityScore: number;
  hrPolicyNote: string;
}

export interface DomainIntel {
  domain: string | null;
  isFreeWebmail: boolean;
  isDisposable: boolean;
  isSuspiciousTld: boolean;
  isTrustedAts: boolean;
  officialBrandMatch?: BrandMatch;
  mxRecords: string[];
  hasMx: boolean | null;
  spfRecord: string | null;
  hasSpf: boolean | null;
  dmarcRecord: string | null;
  hasDmarc: boolean | null;
  domainCreatedAt: string | null;
  domainAgeDays: number | null;
  lookupStatus: "OK" | "SKIPPED" | "PARTIAL" | "FAILED";
  notes: string[];
}

export interface CategoryScore {
  key: CategoryKey;
  label: string;
  score: number;
  maxScore: number;
  percentage: number;
  findingsCount: number;
}

export interface AiAuditResult {
  provider: string;
  model: string;
  verdict: string;
  summary: string;
  additionalRedFlags: string[];
  verificationQuestions: string[];
}

export interface AnalysisInput {
  text: string;
  inputType?: InputType;
  claimedCompany?: string;
  recruiterEmail?: string;
  jobTitle?: string;
  offeredSalary?: string;
  sourceUrl?: string;
  fileName?: string;
  performLiveLookups?: boolean;
  performAiAudit?: boolean;
}

export interface AnalysisResult {
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  detectedInputType: DetectedInputType;
  verdictHeadline: string;
  verdictSummary: string;
  suggestedTitle: string;
  resolvedCompany: string | null;
  resolvedEmail: string | null;
  resolvedDomain: string | null;
  resolvedJobTitle: string | null;
  resolvedSalary: string | null;
  mlProbability?: number;
  mlPoints?: number;
  unwrappedLinks?: UnwrappedLink[];
  salaryAssessment?: SalaryAssessment | null;
  categoryScores: CategoryScore[];
  findings: Finding[];
  positiveSignals: PositiveSignal[];
  entities: ExtractedEntities;
  domainIntel: DomainIntel;
  recommendations: string[];
  recommendationsHi?: string[];
  safeReplyTemplate: string;
  aiAudit?: AiAuditResult | null;
}
