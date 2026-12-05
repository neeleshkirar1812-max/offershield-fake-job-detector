import { NextResponse } from "next/server";
import type { Finding } from "@/lib/analyzer/types";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [scans, communityCount, topReports] = await Promise.all([
      prisma.jobScan.findMany({
        orderBy: { createdAt: "desc" },
        take: 250,
        select: {
          id: true,
          inputType: true,
          claimedCompany: true,
          riskScore: true,
          riskLevel: true,
          findings: true,
          createdAt: true,
        },
      }),
      prisma.communityReport.count(),
      prisma.communityReport.findMany({
        orderBy: { reportCount: "desc" },
        take: 8,
      }),
    ]);

    const riskBuckets = {
      CRITICAL: 0,
      HIGH: 0,
      MODERATE: 0,
      LOW: 0,
    };

    const byInputType: Record<string, number> = {
      OFFER_LETTER: 0,
      EMAIL: 0,
      JOB_POST: 0,
      RECRUITER_PROFILE: 0,
    };

    const ruleCounts = new Map<string, { title: string; count: number; severity: string }>();
    const brandCounts = new Map<string, number>();

    let scoreSum = 0;

    for (const scan of scans) {
      scoreSum += scan.riskScore;
      if (scan.riskLevel in riskBuckets) {
        riskBuckets[scan.riskLevel as keyof typeof riskBuckets] += 1;
      }
      if (scan.inputType in byInputType) {
        byInputType[scan.inputType] += 1;
      }

      if (scan.riskScore >= 50 && scan.claimedCompany) {
        brandCounts.set(
          scan.claimedCompany,
          (brandCounts.get(scan.claimedCompany) || 0) + 1
        );
      }

      try {
        const parsedFindings = JSON.parse(scan.findings) as Finding[];
        for (const f of parsedFindings) {
          const existing = ruleCounts.get(f.ruleCode);
          if (existing) {
            existing.count += 1;
          } else {
            ruleCounts.set(f.ruleCode, {
              title: f.title,
              count: 1,
              severity: f.severity,
            });
          }
        }
      } catch {
        // Ignore malformed findings JSON
      }
    }

    const topRules = Array.from(ruleCounts.entries())
      .map(([ruleCode, val]) => ({ ruleCode, ...val }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const topImpersonatedBrands = Array.from(brandCounts.entries())
      .map(([brand, count]) => ({ brand, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return NextResponse.json({
      totalScans: scans.length,
      averageRiskScore: scans.length ? Math.round(scoreSum / scans.length) : 0,
      scamDetectionRate: scans.length
        ? Math.round(
            ((riskBuckets.CRITICAL + riskBuckets.HIGH) / scans.length) * 100
          )
        : 0,
      communityReportCount: communityCount,
      riskBuckets,
      byInputType,
      topRules,
      topImpersonatedBrands,
      topReports,
    });
  } catch (err) {
    console.error("GET /api/analytics error:", err);
    return NextResponse.json(
      { error: "Failed to load analytics." },
      { status: 500 }
    );
  }
}
