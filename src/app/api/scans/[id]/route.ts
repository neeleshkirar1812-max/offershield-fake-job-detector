import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const FeedbackSchema = z.object({
  userFeedback: z.enum(["CONFIRMED_SCAM", "LEGITIMATE", "UNSURE"]),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const scan = await prisma.jobScan.findUnique({ where: { id } });

    if (!scan) {
      return NextResponse.json({ error: "Scan report not found." }, { status: 404 });
    }

    return NextResponse.json({
      ...scan,
      categoryScores: JSON.parse(scan.categoryScores),
      findings: JSON.parse(scan.findings),
      positiveSignals: JSON.parse(scan.positiveSignals),
      entities: JSON.parse(scan.entities),
      domainIntel: JSON.parse(scan.domainIntel),
      recommendations: JSON.parse(scan.recommendations),
      aiAudit: scan.aiAudit ? JSON.parse(scan.aiAudit) : null,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load scan report." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = FeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid feedback value." }, { status: 400 });
    }

    const updated = await prisma.jobScan.update({
      where: { id },
      data: { userFeedback: parsed.data.userFeedback },
      select: { id: true, userFeedback: true },
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Failed to update scan feedback." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.jobScan.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete scan report." },
      { status: 404 }
    );
  }
}
