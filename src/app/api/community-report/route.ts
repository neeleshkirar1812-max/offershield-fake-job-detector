import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const CreateReportSchema = z.object({
  reportedEntity: z.string().trim().min(3).max(160),
  entityType: z.enum(["EMAIL", "DOMAIN", "PHONE", "TELEGRAM", "UPI"]),
  impersonatedBrand: z.string().trim().max(120).optional(),
  feeDemanded: z.string().trim().max(80).optional(),
  notes: z.string().trim().min(5).max(500),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const entityType = searchParams.get("entityType")?.trim() || "";

    const where: Record<string, unknown> = {};
    if (entityType && entityType !== "ALL") {
      where.entityType = entityType;
    }
    if (q) {
      where.OR = [
        { reportedEntity: { contains: q } },
        { impersonatedBrand: { contains: q } },
        { notes: { contains: q } },
      ];
    }

    const reports = await prisma.communityReport.findMany({
      where,
      orderBy: [{ reportCount: "desc" }, { updatedAt: "desc" }],
      take: 50,
    });

    return NextResponse.json({ reports });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch threat registry." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`report:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many reports submitted. Please wait before submitting again." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await req.json();
    const parsed = CreateReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report submission." },
        { status: 400 }
      );
    }

    const normalizedEntity = parsed.data.reportedEntity.toLowerCase();

    const existing = await prisma.communityReport.findUnique({
      where: { reportedEntity: normalizedEntity },
    });

    if (existing) {
      const updated = await prisma.communityReport.update({
        where: { id: existing.id },
        data: {
          reportCount: { increment: 1 },
          notes: parsed.data.notes,
          impersonatedBrand:
            parsed.data.impersonatedBrand || existing.impersonatedBrand,
          feeDemanded: parsed.data.feeDemanded || existing.feeDemanded,
        },
      });
      return NextResponse.json({ report: updated, incremented: true });
    }

    const created = await prisma.communityReport.create({
      data: {
        reportedEntity: normalizedEntity,
        entityType: parsed.data.entityType,
        impersonatedBrand: parsed.data.impersonatedBrand || null,
        feeDemanded: parsed.data.feeDemanded || null,
        notes: parsed.data.notes,
      },
    });

    return NextResponse.json({ report: created, incremented: false }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to submit scam entity report." },
      { status: 500 }
    );
  }
}
