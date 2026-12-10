import type { SalaryAssessment } from "./types";

const PAY_PERIOD_REGEX =
  /(?:₹|rs\.?|inr|\$)\s*([\d,]+(?:\.\d+)?)\s*(k|lakh|lakhs|lpa)?\s*(?:[-–to]+\s*(?:₹|rs\.?|inr|\$)?\s*[\d,]+(?:\.\d+)?\s*(?:k|lakh|lakhs|lpa)?)?\s*(?:\/|\b(?:per|har|prati)\s+)?\s*(day|daily|rozana|rojana|roz|din|week|weekly|hafte|hafta|month|monthly|mahina|mahine|mah|hr|hour|hourly|ghante|ghanta|annum|year|yr|saal|salana|lpa)\b/gi;

const LPA_REGEX = /\b(\d+(?:\.\d+)?)\s*(?:lpa|lakhs?\s*(?:per\s*annum|pa))\b/gi;

const LOW_BARRIER_CONTEXT =
  /\b(?:data\s*entry|copy\s*paste|typing|form\s*filling|ad\s*posting|sms\s*sending|no\s*(?:interview|experience|skills?|qualification|coding)|bina\s*interview|seedha\s*joining|anyone\s*can|10th\s*pass|12th\s*pass|housewives?|mobile\s*(?:phone|se(?:\s*kaam)?)|ghar\s*baithe|1\s*[-–]?\s*2\s*hours?\s*(?:daily|a\s*day)|part\s*time)\b/i;

const LEGIT_TECH_CONTEXT =
  /\b(?:software\s*engineer|developer|distributed\s*systems|coding\s*assessment|system\s*design|b\.?tech|m\.?tech|computer\s*science|backend|frontend|devops|sde)\b/i;

export function assessSalaryRealism(
  text: string,
  explicitSalary?: string | null
): SalaryAssessment | null {
  const combined = `${explicitSalary || ""} ${text}`;
  const isLowBarrier = LOW_BARRIER_CONTEXT.test(text);
  const isLegitTech = LEGIT_TECH_CONTEXT.test(text);

  let maxMonthlyInr = 0;
  let maxAnnualInr = 0;
  let matchedSnippet = "";

  for (const match of combined.matchAll(LPA_REGEX)) {
    const lpa = parseFloat(match[1]);
    if (!Number.isNaN(lpa) && lpa > 0 && lpa < 200) {
      const annual = lpa * 100_000;
      if (annual > maxAnnualInr) {
        maxAnnualInr = annual;
        maxMonthlyInr = Math.round(annual / 12);
        matchedSnippet = match[0];
      }
    }
  }

  for (const match of combined.matchAll(PAY_PERIOD_REGEX)) {
    const rawNum = parseFloat((match[1] || "").replace(/,/g, ""));
    if (Number.isNaN(rawNum) || rawNum <= 0) continue;

    const unitScale = (match[2] || "").toLowerCase();
    const period = (match[3] || "").toLowerCase();
    const isUsd = match[0].trim().startsWith("$");

    let amount = rawNum;
    if (unitScale === "k") amount *= 1_000;
    if (unitScale === "lakh" || unitScale === "lakhs") amount *= 100_000;
    if (unitScale === "lpa" || period === "lpa") {
      const annual = rawNum * 100_000;
      if (annual > maxAnnualInr) {
        maxAnnualInr = annual;
        maxMonthlyInr = Math.round(annual / 12);
        matchedSnippet = match[0].trim();
      }
      continue;
    }

    if (isUsd) amount *= 84; // Approximate INR conversion for realism check

    if (!period) continue;

    let monthly = 0;
    if (
      period === "day" ||
      period === "daily" ||
      period === "rozana" ||
      period === "rojana" ||
      period === "roz" ||
      period === "din"
    ) {
      monthly = amount * 26;
    } else if (
      period === "week" ||
      period === "weekly" ||
      period === "hafte" ||
      period === "hafta"
    ) {
      monthly = amount * 4.3;
    } else if (
      period === "hr" ||
      period === "hour" ||
      period === "hourly" ||
      period === "ghante" ||
      period === "ghanta"
    ) {
      monthly = amount * 40; // Part-time benchmark
    } else if (
      period === "month" ||
      period === "monthly" ||
      period === "mahina" ||
      period === "mahine" ||
      period === "mah"
    ) {
      monthly = amount;
    } else if (
      period === "annum" ||
      period === "year" ||
      period === "yr" ||
      period === "saal" ||
      period === "salana"
    ) {
      monthly = amount / 12;
    }

    if (monthly > maxMonthlyInr) {
      maxMonthlyInr = Math.round(monthly);
      maxAnnualInr = Math.round(monthly * 12);
      matchedSnippet = match[0].trim();
    }
  }

  if (maxMonthlyInr === 0) return null;

  const formattedMonthly = `₹${maxMonthlyInr.toLocaleString("en-IN")}/month`;
  const formattedLpa = `${(maxAnnualInr / 100_000).toFixed(1)} LPA`;

  // Flag unrealistic offers:
  // 1) Low-barrier / typing / WFH / no-interview job promising >= ₹45,000/month (~5.4 LPA)
  // 2) Or any entry/fresher pitch without genuine engineering context promising >= ₹1,20,000/month (~14.4 LPA)
  const isUnrealistic =
    (isLowBarrier && maxMonthlyInr >= 45_000) ||
    (!isLegitTech && /\bfresher\b/i.test(text) && maxMonthlyInr >= 120_000);

  if (isUnrealistic) {
    return {
      parsedAnnualInr: maxAnnualInr,
      parsedMonthlyInr: maxMonthlyInr,
      isUnrealistic: true,
      summary: `${matchedSnippet} equals ~${formattedMonthly} (${formattedLpa}), which is unrealistic for a low-barrier / no-interview role.`,
    };
  }

  return {
    parsedAnnualInr: maxAnnualInr,
    parsedMonthlyInr: maxMonthlyInr,
    isUnrealistic: false,
    summary: `Estimated pay ~${formattedMonthly} (${formattedLpa}).`,
  };
}
