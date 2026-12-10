import { NextResponse } from "next/server";
import { z } from "zod";
import { findMentionedBrands } from "@/lib/analyzer/brands";
import { buildBaseDomainIntel } from "@/lib/analyzer/engine";
import { runLiveDomainLookup } from "@/lib/forensics";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const SingleDomainCheckSchema = z.object({
  emailOrDomain: z.string().trim().min(3).max(200),
  claimedCompany: z.string().trim().max(120).optional(),
});

const BatchDomainCheckSchema = z.object({
  items: z.array(z.string().trim().min(3).max(200)).min(1).max(10),
  claimedCompany: z.string().trim().max(120).optional(),
});

function parseInputDomain(input: string): { raw: string; domain: string } {
  let raw = input.trim().toLowerCase();
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    try {
      raw = new URL(raw).hostname.replace(/^www\./, "");
    } catch {
      // keep raw
    }
  }
  const domain = raw.includes("@") ? raw.split("@")[1] : raw.replace(/^www\./, "");
  return { raw, domain };
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`domain:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded for domain lookups. Please try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await req.json();

    // Batch mode (up to 10 contacts/domains at once)
    if (Array.isArray(body?.items)) {
      const parsedBatch = BatchDomainCheckSchema.safeParse(body);
      if (!parsedBatch.success) {
        return NextResponse.json(
          { error: "Provide 1 to 10 valid recruiter emails or domains." },
          { status: 400 }
        );
      }

      const mentioned = findMentionedBrands(
        parsedBatch.data.claimedCompany || "",
        parsedBatch.data.claimedCompany
      );

      const results = await Promise.all(
        parsedBatch.data.items.map(async (item) => {
          const { raw, domain } = parseInputDomain(item);
          const base = buildBaseDomainIntel(domain, mentioned);
          const live = await runLiveDomainLookup(domain);
          const domainIntel = {
            ...base,
            ...live,
            notes: [...base.notes, ...(live.notes || [])],
          };
          const reports = await prisma.communityReport.findMany({
            where: { OR: [{ reportedEntity: raw }, { reportedEntity: domain }] },
            orderBy: { reportCount: "desc" },
          });
          return { input: raw, domain, domainIntel, communityReports: reports };
        })
      );

      return NextResponse.json({ results });
    }

    const parsed = SingleDomainCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid recruiter email or domain." },
        { status: 400 }
      );
    }

    const { raw, domain } = parseInputDomain(parsed.data.emailOrDomain);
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
        OR: [{ reportedEntity: raw }, { reportedEntity: domain }],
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
