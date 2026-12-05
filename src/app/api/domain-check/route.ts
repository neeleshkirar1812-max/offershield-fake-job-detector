import { NextResponse } from "next/server";
import { z } from "zod";
import { findMentionedBrands } from "@/lib/analyzer/brands";
import { buildBaseDomainIntel } from "@/lib/analyzer/engine";
import { runLiveDomainLookup } from "@/lib/forensics";
import { prisma } from "@/lib/prisma";

const DomainCheckSchema = z.object({
  emailOrDomain: z.string().trim().min(3).max(200),
  claimedCompany: z.string().trim().max(120).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = DomainCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid recruiter email or domain." },
        { status: 400 }
      );
    }

    let raw = parsed.data.emailOrDomain.toLowerCase();
    if (raw.startsWith("http://") || raw.startsWith("https://")) {
      try {
        raw = new URL(raw).hostname.replace(/^www\./, "");
      } catch {
        // keep raw
      }
    }

    const isEmail = raw.includes("@");
    const domain = isEmail ? raw.split("@")[1] : raw.replace(/^www\./, "");
    const mentioned = findMentionedBrands(
      parsed.data.claimedCompany || "",
      parsed.data.claimedCompany
    );

    const base = buildBaseDomainIntel(domain, mentioned);
    const live = await runLiveDomainLookup(domain);
    const domainIntel = {
      ...base,
      ...live,
      notes: [...base.notes, ...(live.notes || [])],
    };

    const communityReports = await prisma.communityReport.findMany({
      where: {
        OR: [
          { reportedEntity: raw },
          { reportedEntity: domain },
        ],
      },
      orderBy: { reportCount: "desc" },
    });

    return NextResponse.json({
      input: raw,
      domain,
      domainIntel,
      communityReports,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to check domain." },
      { status: 500 }
    );
  }
}
