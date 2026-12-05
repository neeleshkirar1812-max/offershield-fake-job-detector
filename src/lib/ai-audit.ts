import type { AiAuditResult, AnalysisResult } from "./analyzer/types";

export async function runOptionalAiAudit(
  text: string,
  preliminary: AnalysisResult
): Promise<AiAuditResult | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

    const prompt = `You are a cybersecurity and campus recruitment fraud analyst helping freshers avoid fake job offer scams.
Analyze the following job post / email / offer letter snippet and compare against our rule-engine preliminary score (${preliminary.riskScore}/100, ${preliminary.riskLevel}).

Return STRICT JSON only with keys:
{
  "verdict": "string (1 short label)",
  "summary": "string (2 concise sentences tailored to a job seeker)",
  "additionalRedFlags": ["string"],
  "verificationQuestions": ["string"]
}

Content (truncated safely):
${text.slice(0, 6000)}`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const raw = response.text?.trim();
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<AiAuditResult>;
    return {
      provider: "Google Gemini",
      model,
      verdict: parsed.verdict || preliminary.verdictHeadline,
      summary: parsed.summary || preliminary.verdictSummary,
      additionalRedFlags: Array.isArray(parsed.additionalRedFlags)
        ? parsed.additionalRedFlags.slice(0, 5)
        : [],
      verificationQuestions: Array.isArray(parsed.verificationQuestions)
        ? parsed.verificationQuestions.slice(0, 5)
        : [],
    };
  } catch {
    return null;
  }
}
