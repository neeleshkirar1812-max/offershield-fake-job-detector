import dns from "node:dns/promises";
import net from "node:net";
import type { InputType } from "./analyzer/types";

export interface ExtractionOutput {
  text: string;
  suggestedInputType: InputType;
  fileName?: string;
  sourceUrl?: string;
  charCount: number;
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|tr|h[1-6]|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseRawEml(rawEml: string): string {
  const splitIdx = rawEml.search(/\r?\n\r?\n/);
  const headerBlock = splitIdx >= 0 ? rawEml.slice(0, splitIdx) : rawEml;
  const bodyBlock = splitIdx >= 0 ? rawEml.slice(splitIdx).trim() : "";

  const wantedHeaders = [
    "From",
    "To",
    "Reply-To",
    "Return-Path",
    "Subject",
    "Date",
    "Received-SPF",
    "Authentication-Results",
    "DKIM-Signature",
  ];

  const unfolded = headerBlock.replace(/\r?\n[ \t]+/g, " ");
  const keptHeaders: string[] = [];

  for (const line of unfolded.split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    const name = line.slice(0, colon).trim();
    if (wantedHeaders.some((w) => w.toLowerCase() === name.toLowerCase())) {
      keptHeaders.push(line.trim());
    }
  }

  let cleanBody = bodyBlock;
  // Handle basic multipart MIME boundary or quoted-printable HTML
  const boundaryMatch = headerBlock.match(/boundary="?([^";\r\n]+)"?/i);
  if (boundaryMatch?.[1]) {
    const parts = bodyBlock.split(`--${boundaryMatch[1]}`);
    const plainPart = parts.find((p) => /content-type:\s*text\/plain/i.test(p));
    const htmlPart = parts.find((p) => /content-type:\s*text\/html/i.test(p));
    const chosen = plainPart || htmlPart || bodyBlock;
    const partSplit = chosen.search(/\r?\n\r?\n/);
    cleanBody = partSplit >= 0 ? chosen.slice(partSplit).trim() : chosen;
  }

  if (/<html|<body|<div|<p>/i.test(cleanBody)) {
    cleanBody = stripHtmlTags(cleanBody);
  }

  cleanBody = cleanBody
    .replace(/=\r?\n/g, "")
    .replace(/=3D/g, "=")
    .replace(/=20/g, " ")
    .trim();

  return [...keptHeaders, "", cleanBody].join("\n").trim();
}

export async function extractTextFromFile(
  fileName: string,
  buffer: Buffer
): Promise<ExtractionOutput> {
  const ext = fileName.split(".").pop()?.toLowerCase() || "";

  if (ext === "txt" || ext === "md" || ext === "csv" || ext === "log") {
    const text = buffer.toString("utf-8").trim();
    return {
      text,
      suggestedInputType: "AUTO",
      fileName,
      charCount: text.length,
    };
  }

  if (ext === "eml") {
    const text = parseRawEml(buffer.toString("utf-8"));
    return {
      text,
      suggestedInputType: "EMAIL",
      fileName,
      charCount: text.length,
    };
  }

  if (ext === "pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    const cleaned = (Array.isArray(text) ? text.join("\n") : text || "").trim();
    if (!cleaned) {
      throw new Error(
        "No selectable text was found in this PDF (it may be a scanned image). Please copy-paste the text or upload a text-based PDF/DOCX."
      );
    }
    return {
      text: cleaned,
      suggestedInputType: "OFFER_LETTER",
      fileName,
      charCount: cleaned.length,
    };
  }

  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    const cleaned = (result.value || "").trim();
    if (!cleaned) {
      throw new Error("This DOCX file appears to have no extractable text.");
    }
    return {
      text: cleaned,
      suggestedInputType: "OFFER_LETTER",
      fileName,
      charCount: cleaned.length,
    };
  }

  throw new Error(
    `Unsupported file format (.${ext || "unknown"}). Supported formats: .pdf, .docx, .eml, .txt`
  );
}

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return (
      lower === "::1" ||
      lower.startsWith("fc") ||
      lower.startsWith("fd") ||
      lower.startsWith("fe80")
    );
  }
  return true;
}

export async function extractTextFromJobUrl(
  rawUrl: string
): Promise<ExtractionOutput> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid URL format. Please include https://");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Local or internal network URLs are blocked for safety.");
  }

  if (net.isIP(host) && isPrivateIp(host)) {
    throw new Error("Private IP addresses cannot be scanned.");
  }

  const resolved = await dns.lookup(host, { all: true }).catch(() => []);
  if (resolved.some((r) => isPrivateIp(r.address))) {
    throw new Error("URL resolves to a restricted private IP address.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": "OfferShield-JobScamScanner/1.0 (+https://localhost)",
        Accept: "text/html, text/plain",
      },
    });
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`Target site responded with HTTP ${response.status}.`);
    }

    const html = (await response.text()).slice(0, 500_000);
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const bodyText = stripHtmlTags(html);
    const combined = `${titleMatch?.[1] ? `Page Title: ${titleMatch[1].trim()}\n` : ""}Source URL: ${parsed.toString()}\n\n${bodyText}`.slice(
      0,
      15000
    );

    if (combined.length < 40) {
      throw new Error(
        "The page returned very little readable text (it may require login or JavaScript rendering). Please copy-paste the job description directly."
      );
    }

    return {
      text: combined,
      suggestedInputType: "JOB_POST",
      sourceUrl: parsed.toString(),
      charCount: combined.length,
    };
  } finally {
    clearTimeout(timer);
  }
}
