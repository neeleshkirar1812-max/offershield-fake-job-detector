import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeTextSync } from "@/lib/analyzer/engine";
import { extractEntities, inferMetadata } from "@/lib/analyzer/entities";
import { runOptionalAiAudit } from "@/lib/ai-audit";
import { runLiveDomainLookup, unwrapShortenedUrls } from "@/lib/forensics";
import { prisma } from "@/lib/prisma";
import { checkPersistentRateLimit, getClientIp } from "@/lib/rate-limit";

const AnalyzeSchema = z.object({
  text: z
    .string()
    .trim()
    .min(20, "Please provide at least 20 characters of job post, email, or offer letter text.")
    .max(50000, "Input text exceeds the 50,000 character limit."),
  inputType: z
    .enum(["AUTO", "JOB_POST", "EMAIL", "OFFER_LETTER", "RECRUITER_PROFILE"])
    .optional()
    .default("AUTO"),
  claimedCompany: z.string().trim().max(120).optional(),
  recruiterEmail: z.string().trim().max(160).optional(),
  jobTitle: z.string().trim().max(140).optional(),
  offeredSalary: z.string().trim().max(100).optional(),
  sourceUrl: z.string().trim().max(500).optional(),
  fileName: z.string().trim().max(200).optional(),
  performLiveLookups: z.boolean().optional().default(true),
  performAiAudit: z.boolean().optional().default(false),
  saveToHistory: z.boolean().optional().default(true),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = await checkPersistentRateLimit(`analyze:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many scan requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await req.json();
    const parsed = AnalyzeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const preEntities = extractEntities(input.text, {
      recruiterEmail: input.recruiterEmail,
      sourceUrl: input.sourceUrl,
      claimedCompany: input.claimedCompany,
    });
    const preMeta = inferMetadata(input.text, preEntities, {
      claimedCompany: input.claimedCompany,
      recruiterEmail: input.recruiterEmail,
      jobTitle: input.jobTitle,
      offeredSalary: input.offeredSalary,
    });

    const [liveIntel, unwrappedLinks] = input.performLiveLookups
      ? await Promise.all([
          runLiveDomainLookup(preMeta.resolvedDomain),
          unwrapShortenedUrls(preEntities.shortenedUrls),
        ])
      : [{ lookupStatus: "SKIPPED" as const }, []];

    const result = analyzeTextSync(input, liveIntel, unwrappedLinks);

    // Check local Community Threat Intelligence table for matches
    const candidatesToMatch = Array.from(
      new Set(
        [
          ...result.entities.emails,
          ...result.entities.domains,
          ...result.entities.upiIds,
          ...result.entities.phones,
          ...result.entities.messagingHandles,
          result.resolvedEmail || "",
          result.resolvedDomain || "",
        ]
          .map((v) => v.toLowerCase().trim())
          .filter(Boolean)
      )
    );

    const communityMatches =
      candidatesToMatch.length > 0
        ? await prisma.communityReport.findMany({
            where: {
              reportedEntity: { in: candidatesToMatch },
            },
            orderBy: { reportCount: "desc" },
            take: 5,
          })
        : [];

    if (communityMatches.length > 0) {
      const topMatch = communityMatches[0];
      result.findings.unshift({
        id: `COMMUNITY_MATCH_${topMatch.id}`,
        ruleCode: "COMMUNITY_THREAT_MATCH",
        category: "identity_spoofing",
        severity: "CRITICAL",
        weight: 30,
        title: `Matched previously reported scam entity (${topMatch.reportedEntity})`,
        description: `Flagged ${topMatch.reportCount} time(s) in OfferShield's threat registry (${topMatch.notes}).`,
        advice: "Do not engage or transfer funds—this contact has already been reported by job seekers.",
        matchText: topMatch.reportedEntity,
      });
      result.riskScore = Math.min(100, Math.max(result.riskScore + 18, 82));
      result.riskLevel =
        result.riskScore >= 75
          ? "CRITICAL"
          : result.riskScore >= 50
          ? "HIGH"
          : result.riskLevel;
      result.verdictHeadline = "Critical Scam Risk — Known Reported Threat";
    }

    if (input.performAiAudit) {
      result.aiAudit = await runOptionalAiAudit(input.text, result);
    }

    let scanId: string | null = null;
    if (input.saveToHistory) {
      const saved = await prisma.jobScan.create({
        data: {
          inputType: result.detectedInputType,
          title: result.suggestedTitle,
          claimedCompany: result.resolvedCompany,
          recruiterEmail: result.resolvedEmail,
          recruiterDomain: result.resolvedDomain,
          jobTitle: result.resolvedJobTitle,
          offeredSalary: result.resolvedSalary,
          sourceUrl: input.sourceUrl || null,
          fileName: input.fileName || null,
          rawText: input.text,
          riskScore: result.riskScore,
          riskLevel: result.riskLevel,
          verdictSummary: result.verdictSummary,
          categoryScores: JSON.stringify(result.categoryScores),
          findings: JSON.stringify(result.findings),
          positiveSignals: JSON.stringify(result.positiveSignals),
          entities: JSON.stringify(result.entities),
          domainIntel: JSON.stringify(result.domainIntel),
          recommendations: JSON.stringify(result.recommendations),
          aiAudit: result.aiAudit ? JSON.stringify(result.aiAudit) : null,
          isSample: false,
        },
      });
      scanId = saved.id;
    }

    return NextResponse.json({
      scanId,
      result,
      communityMatches,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  } catch (err) {
    console.error("Analyze API error:", err);
    return NextResponse.json(
      { error: "Failed to analyze submission. Please try again." },
      { status: 500 }
    );
  }
}
