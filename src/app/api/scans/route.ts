import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const riskLevel = searchParams.get("riskLevel")?.trim() || "";
    const inputType = searchParams.get("inputType")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 40)));

    const where: Record<string, unknown> = {};
    if (riskLevel && riskLevel !== "ALL") {
      where.riskLevel = riskLevel;
    }
    if (inputType && inputType !== "ALL") {
      where.inputType = inputType;
    }
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { claimedCompany: { contains: q } },
        { recruiterEmail: { contains: q } },
        { recruiterDomain: { contains: q } },
        { jobTitle: { contains: q } },
      ];
    }

    const [scans, totalCount] = await Promise.all([
      prisma.jobScan.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true,
          inputType: true,
          title: true,
          claimedCompany: true,
          recruiterEmail: true,
          recruiterDomain: true,
          jobTitle: true,
          offeredSalary: true,
          riskScore: true,
          riskLevel: true,
          verdictSummary: true,
          isSample: true,
          userFeedback: true,
          createdAt: true,
        },
      }),
      prisma.jobScan.count({ where }),
    ]);

    return NextResponse.json({ scans, totalCount });
  } catch (err) {
    console.error("GET /api/scans error:", err);
    return NextResponse.json(
      { error: "Failed to load scan history." },
      { status: 500 }
    );
  }
}
