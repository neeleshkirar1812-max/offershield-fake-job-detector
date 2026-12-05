import dns from "node:dns/promises";
import { extractRegistrableDomain, FREE_WEBMAIL_DOMAINS } from "./analyzer/brands";
import type { DomainIntel } from "./analyzer/types";

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out")), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function lookupRdapCreationDate(
  registrableDomain: string
): Promise<{ createdAt: string | null; ageDays: number | null }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      `https://rdap.org/domain/${encodeURIComponent(registrableDomain)}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/rdap+json, application/json" },
      }
    );
    clearTimeout(timer);
    if (!res.ok) return { createdAt: null, ageDays: null };

    const data = (await res.json()) as {
      events?: Array<{ eventAction?: string; eventDate?: string }>;
    };
    const regEvent = data.events?.find(
      (e) => e.eventAction === "registration" || e.eventAction === "last changed"
    );
    const dateStr = regEvent?.eventDate;
    if (!dateStr) return { createdAt: null, ageDays: null };

    const createdMs = Date.parse(dateStr);
    if (Number.isNaN(createdMs)) return { createdAt: null, ageDays: null };

    const ageDays = Math.max(
      0,
      Math.floor((Date.now() - createdMs) / (1000 * 60 * 60 * 24))
    );
    return {
      createdAt: new Date(createdMs).toISOString().slice(0, 10),
      ageDays,
    };
  } catch {
    return { createdAt: null, ageDays: null };
  }
}

export async function runLiveDomainLookup(
  domain: string | null
): Promise<Partial<DomainIntel>> {
  if (!domain) {
    return { lookupStatus: "SKIPPED" };
  }

  const clean = domain.toLowerCase().trim();
  const rootDomain = extractRegistrableDomain(clean);
  const notes: string[] = [];

  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(clean)) {
    return { lookupStatus: "FAILED", notes: ["Invalid domain syntax."] };
  }

  let mxRecords: string[] = [];
  let hasMx: boolean | null = null;
  let spfRecord: string | null = null;
  let hasSpf: boolean | null = null;
  let dmarcRecord: string | null = null;
  let hasDmarc: boolean | null = null;

  const [mxRes, txtRes, dmarcRes, rdapRes] = await Promise.allSettled([
    withTimeout(dns.resolveMx(clean), 2000),
    withTimeout(dns.resolveTxt(clean), 2000),
    withTimeout(dns.resolveTxt(`_dmarc.${rootDomain}`), 2000),
    FREE_WEBMAIL_DOMAINS.has(clean)
      ? Promise.resolve({ createdAt: null, ageDays: null })
      : lookupRdapCreationDate(rootDomain),
  ]);

  if (mxRes.status === "fulfilled") {
    mxRecords = mxRes.value
      .sort((a, b) => a.priority - b.priority)
      .slice(0, 4)
      .map((m) => m.exchange);
    hasMx = mxRecords.length > 0;
  } else {
    const code = (mxRes.reason as NodeJS.ErrnoException | undefined)?.code;
    if (code === "ENOTFOUND" || code === "ENODATA") {
      hasMx = false;
      notes.push(`No MX mail exchange records found for ${clean}.`);
    }
  }

  if (txtRes.status === "fulfilled") {
    const flatTxt = txtRes.value.map((chunks) => chunks.join(""));
    spfRecord =
      flatTxt.find((t) => t.toLowerCase().startsWith("v=spf1")) || null;
    hasSpf = Boolean(spfRecord);
  }

  if (dmarcRes.status === "fulfilled") {
    const flatDmarc = dmarcRes.value.map((chunks) => chunks.join(""));
    dmarcRecord =
      flatDmarc.find((t) => t.toLowerCase().startsWith("v=dmarc1")) || null;
    hasDmarc = Boolean(dmarcRecord);
  }

  let domainCreatedAt: string | null = null;
  let domainAgeDays: number | null = null;
  if (rdapRes.status === "fulfilled") {
    domainCreatedAt = rdapRes.value.createdAt;
    domainAgeDays = rdapRes.value.ageDays;
    if (domainAgeDays !== null) {
      notes.push(
        `Domain registered on ${domainCreatedAt} (~${domainAgeDays} days ago).`
      );
    }
  }

  const anySuccess =
    hasMx !== null || hasSpf !== null || hasDmarc !== null || domainAgeDays !== null;

  return {
    mxRecords,
    hasMx,
    spfRecord,
    hasSpf,
    dmarcRecord,
    hasDmarc,
    domainCreatedAt,
    domainAgeDays,
    lookupStatus: anySuccess ? "OK" : "PARTIAL",
    notes,
  };
}
