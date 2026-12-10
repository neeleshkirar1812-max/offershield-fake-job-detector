import { NextResponse } from "next/server";
import {
  extractTextFromFile,
  extractTextFromJobUrl,
  ScannedPdfError,
} from "@/lib/extractors";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`extract:${ip}`, 25, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many extraction requests. Please wait a minute and retry." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  try {
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "No file uploaded." },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: "File exceeds 5 MB limit." },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const extracted = await extractTextFromFile(
        file.name,
        Buffer.from(arrayBuffer)
      );
      return NextResponse.json(extracted);
    }

    const body = (await req.json()) as { url?: string };
    if (!body?.url?.trim()) {
      return NextResponse.json(
        { error: "Provide a file upload or a job posting URL." },
        { status: 400 }
      );
    }

    const extracted = await extractTextFromJobUrl(body.url);
    return NextResponse.json(extracted);
  } catch (err) {
    if (err instanceof ScannedPdfError) {
      return NextResponse.json(
        { error: err.message, isScannedPdf: true },
        { status: 422 }
      );
    }
    const message =
      err instanceof Error ? err.message : "Failed to extract text.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
