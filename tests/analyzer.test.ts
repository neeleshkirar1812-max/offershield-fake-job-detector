import test from "node:test";
import assert from "node:assert/strict";
import { analyzeTextSync } from "../src/lib/analyzer/engine";
import {
  classifyJobTextProbability,
  evaluateClassifierMetrics,
} from "../src/lib/analyzer/ml-classifier";
import { assessSalaryRealism } from "../src/lib/analyzer/salary";
import { parseRawEml, ScannedPdfError } from "../src/lib/extractors";
import { SAMPLE_CASES } from "../src/lib/samples";

test("detects critical scam patterns in all scam sample cases", () => {
  const scamSamples = SAMPLE_CASES.filter((s) => s.expectedRisk !== "LOW");
  assert.ok(scamSamples.length >= 4);

  for (const sample of scamSamples) {
    const result = analyzeTextSync({
      text: sample.text,
      inputType: sample.inputType,
      claimedCompany: sample.claimedCompany,
      recruiterEmail: sample.recruiterEmail,
      jobTitle: sample.jobTitle,
      offeredSalary: sample.offeredSalary,
    });

    assert.ok(
      result.riskScore >= 75,
      `Expected ${sample.id} to score >= 75, got ${result.riskScore}`
    );
    assert.equal(result.riskLevel, "CRITICAL");
    assert.ok(result.findings.length >= 2);
  }
});

test("keeps legitimate campus offers and job posts at LOW risk", () => {
  const safeSamples = SAMPLE_CASES.filter((s) => s.expectedRisk === "LOW");
  assert.ok(safeSamples.length >= 2);

  for (const sample of safeSamples) {
    const result = analyzeTextSync({
      text: sample.text,
      inputType: sample.inputType,
      claimedCompany: sample.claimedCompany,
      recruiterEmail: sample.recruiterEmail,
      jobTitle: sample.jobTitle,
      offeredSalary: sample.offeredSalary,
    });

    assert.ok(
      result.riskScore < 25,
      `Expected ${sample.id} to score < 25, got ${result.riskScore} (findings: ${result.findings.map((f) => f.ruleCode).join(", ")})`
    );
    assert.equal(result.riskLevel, "LOW");
    assert.ok(result.positiveSignals.length >= 2);
  }
});

test("negation guard avoids flagging anti-scam registration fee disclaimers", () => {
  const text = `Acme Software Labs invites applications for Graduate Engineer Trainee.
Selection involves two technical interviews and an HR discussion.
Important: Acme Software Labs never charges any registration fee, security deposit, or laptop charges at any stage.`;

  const result = analyzeTextSync({
    text,
    recruiterEmail: "careers@acmesoftwarelabs.com",
  });

  const paymentFindings = result.findings.filter(
    (f) => f.category === "payment_demand"
  );
  assert.equal(paymentFindings.length, 0);
  assert.equal(result.riskLevel, "LOW");
});

test("flags Reply-To mismatch and SPF failure in email headers", () => {
  const rawEmail = `From: "Wipro Careers" <hr@wipro.com>
Reply-To: wipro.fresher.desk@gmail.com
Subject: Urgent Offer Confirmation
Authentication-Results: mx.example.com; spf=fail; dkim=fail

Dear Candidate, your offer letter is ready. Send ₹1,500 processing fee via UPI.`;

  const result = analyzeTextSync({ text: rawEmail, inputType: "EMAIL" });
  const codes = new Set(result.findings.map((f) => f.ruleCode));

  assert.ok(codes.has("HDR_REPLY_TO_MISMATCH"));
  assert.ok(codes.has("HDR_AUTH_FAIL"));
  assert.ok(codes.has("PAY_REG_FEE"));
  assert.equal(result.riskLevel, "CRITICAL");
});

test("detects lookalike domain spoofing even without fee text", () => {
  const result = analyzeTextSync({
    text: `Congratulations! You have cleared the Accenture interview. Visit https://accenture-hiring.xyz/portal to proceed.`,
    claimedCompany: "Accenture",
    recruiterEmail: "hr@accenture-hiring.xyz",
  });

  const codes = new Set(result.findings.map((f) => f.ruleCode));
  assert.ok(codes.has("ID_LOOKALIKE_DOMAIN"));
  assert.ok(codes.has("ID_SUSPICIOUS_TLD"));
  assert.ok(result.riskScore >= 60);
});

test("catches obfuscated fee keywords while ignoring normal text", () => {
  const result = analyzeTextSync({
    text: `Congratulations! Pay a small r.e.g.i.s.t.r.a.t.i.o.n f.e.e of 1999 to confirm joining.`,
    recruiterEmail: "desk@randomhiring.xyz",
  });
  const codes = new Set(result.findings.map((f) => f.ruleCode));
  assert.ok(codes.has("PAY_OBFUSCATED_FEE"));
  assert.ok(result.riskScore >= 68);
});

test("detects Hinglish job scam patterns across payment, process, and urgency", () => {
  const result = analyzeTextSync({
    text: `Badhai ho! Aapka bina interview seedha joining ke liye selection hua hai.
Ghar baithe kamao ₹5000 rozana. Aaj hi pay karo aur fees jama karo ₹1499 UPI se warna seat cancel ho jayegi.
Jankari ke liye message karo on WhatsApp +91-9876543210 aur Aadhar aur bank details bhejo.`,
    recruiterEmail: "hrdesk@gmail.com",
  });

  const codes = new Set(result.findings.map((f) => f.ruleCode));
  assert.ok(codes.has("PAY_REG_FEE"));
  assert.ok(codes.has("OFF_NO_INTERVIEW"));
  assert.ok(codes.has("URG_ARTIFICIAL_DEADLINE"));
  assert.ok(codes.has("OFF_MESSAGING_APP"));
  assert.ok(codes.has("DOC_SENSITIVE_PII_PREJOIN"));
  assert.equal(result.riskLevel, "CRITICAL");
  assert.ok(result.riskScore >= 85);
});

test("Hinglish negation guard skips anti-scam disclaimers in Hinglish", () => {
  const result = analyzeTextSync({
    text: `Humari official hiring team kabhi nahi maangti koi bhi registration fee ya joining amount.
Selection strictly technical interview aur coding test ke basis par hoga.`,
    recruiterEmail: "careers@acmesoftwarelabs.com",
  });

  const paymentFindings = result.findings.filter(
    (f) => f.category === "payment_demand"
  );
  assert.equal(paymentFindings.length, 0);
  assert.equal(result.riskLevel, "LOW");
});

test("assessSalaryRealism normalizes daily WFH rates and flags unrealistic low-barrier pay", () => {
  const highDaily = assessSalaryRealism(
    "Easy data entry typing job from home, no skills required, earn ₹4,000 per day!"
  );
  assert.ok(highDaily);
  assert.equal(highDaily.isUnrealistic, true);
  assert.equal(highDaily.parsedMonthlyInr, 104000);
  assert.equal(highDaily.parsedAnnualInr, 1248000);
  assert.match(highDaily.summary, /unrealistic/i);
});

test("assessSalaryRealism treats legitimate engineering LPA offers as realistic", () => {
  const legitSwe = assessSalaryRealism(
    "Software Engineer role requiring B.Tech Computer Science and coding assessment. Compensation: 12 LPA fixed CTC.",
    "12 LPA"
  );
  assert.ok(legitSwe);
  assert.equal(legitSwe.isUnrealistic, false);
  assert.equal(legitSwe.parsedMonthlyInr, 100000);
  assert.equal(legitSwe.parsedAnnualInr, 1200000);
});

test("assessSalaryRealism converts weekly USD offers and flags part-time outliers", () => {
  const usdScam = assessSalaryRealism(
    "Copy paste part time work, no experience needed, get paid $800 per week via USDT."
  );
  assert.ok(usdScam);
  assert.equal(usdScam.isUnrealistic, true);
  assert.ok((usdScam.parsedMonthlyInr ?? 0) >= 250000);
});

test("detects cross-document brand contradiction in cloned offer letters", () => {
  const result = analyzeTextSync({
    text: `APPOINTMENT LETTER — Tata Consultancy Services (TCS)
Dear Candidate,
We are pleased to offer you the position of Software Trainee.
For onboarding confirmation, contact the Infosys Limited HR coordination desk below.`,
    inputType: "OFFER_LETTER",
    recruiterEmail: "onboarding@randomrecruit.xyz",
  });

  const codes = new Set(result.findings.map((f) => f.ruleCode));
  assert.ok(codes.has("DOC_BRAND_CONTRADICTION"));
  assert.ok(codes.has("DOC_GENERIC_SALUTATION"));
});

test("flags common scam spelling typos in fake offer communications", () => {
  const result = analyzeTextSync({
    text: `Congratualtions! Your salery is finalized. Please send verfication documnts immediatly for refunable registartion.`,
    recruiterEmail: "hr@randomdesk.xyz",
  });

  const codes = new Set(result.findings.map((f) => f.ruleCode));
  assert.ok(codes.has("DOC_SCAM_TYPOS"));
});

test("flags unwrapped shortened links resolving to lookalike or risky TLD domains", () => {
  const result = analyzeTextSync(
    {
      text: `Congratulations on your Infosys selection. Complete verification at https://bit.ly/3infy-portal today.`,
      claimedCompany: "Infosys",
      recruiterEmail: "careers@infosys.com",
    },
    undefined,
    [
      {
        shortUrl: "https://bit.ly/3infy-portal",
        finalUrl: "https://infosys-careers.xyz/pay",
        finalDomain: "infosys-careers.xyz",
        hops: 2,
      },
    ]
  );

  const codes = new Set(result.findings.map((f) => f.ruleCode));
  assert.ok(codes.has("OFF_SHORTENED_URL"));
  assert.ok(codes.has("OFF_UNWRAPPED_PHISHING_URL"));
  assert.equal(result.unwrappedLinks?.length, 1);
  assert.ok(result.riskScore >= 60);
});

test("ML Naive Bayes classifier separates Hinglish/English scams from legit offers", () => {
  const scamProb = classifyJobTextProbability(
    "Congratulations selected without interview pay refundable registration fee security deposit via UPI fees jama karo bina interview whatsapp"
  );
  const legitProb = classifyJobTextProbability(
    "Following technical interviews and coding assessment system design round please review fixed ctc basic pay hra provident fund epf official corporate careers portal"
  );

  assert.ok(scamProb >= 0.8, `Expected scamProb >= 0.8, got ${scamProb}`);
  assert.ok(legitProb <= 0.35, `Expected legitProb <= 0.35, got ${legitProb}`);
});

test("analyzeTextSync populates ML confidence metrics and bilingual Hindi/Hinglish recommendations", () => {
  const scamResult = analyzeTextSync({
    text: `Congratulations! Selected without interview. Pay refundable registration fee ₹1,999 via UPI today or offer cancelled. Contact WhatsApp.`,
    claimedCompany: "Wipro",
    recruiterEmail: "wipro.hr@gmail.com",
  });

  assert.ok((scamResult.mlProbability ?? 0) >= 0.65);
  assert.ok((scamResult.mlPoints ?? 0) > 0);
  assert.ok(scamResult.recommendations.length >= 2);
  assert.ok((scamResult.recommendationsHi?.length ?? 0) >= 2);
  const joinedHi = (scamResult.recommendationsHi ?? []).join(" ");
  assert.ok(joinedHi.includes("1930"));
  assert.ok(joinedHi.includes("cybercrime.gov.in"));
});

test("parseRawEml extracts key headers, unfolds headers, and decodes quoted-printable bodies", () => {
  const rawEml = [
    'From: "HR Desk" <hr@fake-tcs.xyz>',
    "Reply-To: recruiter@gmail.com",
    "Return-Path: <bounce@mailer.xyz>",
    "Subject: Urgent Offer Letter",
    "Authentication-Results: mx.google.com;",
    " spf=fail (sender IP not permitted) dkim=fail",
    "Content-Type: multipart/alternative; boundary=\"BOUND123\"",
    "",
    "--BOUND123",
    "Content-Type: text/plain; charset=utf-8",
    "",
    "Dear Candidate,=20",
    "Pay fee=3D1500 today.=\r\n Next step here.",
    "--BOUND123--",
  ].join("\r\n");

  const parsed = parseRawEml(rawEml);
  assert.match(parsed, /^From: "HR Desk" <hr@fake-tcs\.xyz>/m);
  assert.match(parsed, /^Reply-To: recruiter@gmail\.com/m);
  assert.match(parsed, /spf=fail \(sender IP not permitted\) dkim=fail/);
  assert.ok(parsed.includes("Pay fee=1500 today. Next step here."));
});

test("verified enterprise domain + anti-scam disclaimer + realistic LPA stays LOW risk", () => {
  const result = analyzeTextSync({
    text: `Infosys Limited — Offer of Employment (Ref: INFY-2026-9081)
Following technical round and system design panel interview, we are pleased to offer you Software Engineer (Fixed CTC 8.5 LPA, basic pay, HRA, EPF, gratuity, probation period 6 months).
Infosys never charges any fee at any stage of recruitment.`,
    inputType: "OFFER_LETTER",
    claimedCompany: "Infosys",
    recruiterEmail: "talent@infosys.com",
  });

  assert.equal(result.riskLevel, "LOW");
  assert.ok(result.riskScore < 20);
  assert.equal(result.salaryAssessment?.isUnrealistic, false);
  const posIds = new Set(result.positiveSignals.map((p) => p.id));
  assert.ok(posIds.has("POS_VERIFIED_BRAND_DOMAIN"));
  assert.ok(posIds.has("POS_ANTI_SCAM_POLICY"));
});

test("assessSalaryRealism and analyzeTextSync normalize Hinglish pay periods (rozana, mahine, hafte)", () => {
  const hinglishDaily = assessSalaryRealism(
    "Bina interview ghar baithe kamao ₹5000 rozana, koi skill nahi chahiye."
  );
  assert.ok(hinglishDaily);
  assert.equal(hinglishDaily.isUnrealistic, true);
  assert.equal(hinglishDaily.parsedMonthlyInr, 130000);

  const hinglishMonthly = assessSalaryRealism(
    "Typing work from home without interview ₹60,000 mahine confirm salary."
  );
  assert.ok(hinglishMonthly);
  assert.equal(hinglishMonthly.isUnrealistic, true);
  assert.equal(hinglishMonthly.parsedMonthlyInr, 60000);

  const fullRun = analyzeTextSync({
    text: `Badhai ho! Bina interview seedha joining. Ghar baithe kamao ₹5000 rozana. Fees jama karo ₹1499 UPI se.`,
    recruiterEmail: "hr.wipro.desk@gmail.com",
  });
  assert.match(fullRun.resolvedSalary || "", /rozana/i);
  assert.ok(fullRun.salaryAssessment?.isUnrealistic);
});

test("ML classifier achieves >= 0.85 precision, recall, and F1 on unseen validation set", () => {
  const validationSet = [
    {
      label: 1 as const,
      text: "Urgent Accenture fresher offer pay refundable security deposit 1999 via phonepe screenshot today",
    },
    {
      label: 1 as const,
      text: "Bina interview seedha joining fees jama karo 1500 whatsapp only aadhar bank details bhejo",
    },
    {
      label: 1 as const,
      text: "Work from home copy paste daily payout 4000 per day no skills no coding 10th pass apply",
    },
    {
      label: 1 as const,
      text: "Telegram youtube like subscribe merchant prepaid vip task usdt binance recharge commission",
    },
    {
      label: 1 as const,
      text: "Congratualtions salery oppertunity send cancelled cheque otp cvv for instant payroll setup",
    },
    {
      label: 1 as const,
      text: "Airport ground staff direct selection call letter transfer uniform gate pass fee via upi",
    },
    {
      label: 0 as const,
      text: "Role software engineer btech computer science coding round system design fixed ctc epf gratuity",
    },
    {
      label: 0 as const,
      text: "Company never charges any registration fee security deposit online assessment via greenhouse portal",
    },
    {
      label: 0 as const,
      text: "Internship stipend monthly react typescript code review mentor 6 months probation notice period",
    },
    {
      label: 0 as const,
      text: "Shortlisted candidates receive microsoft teams interview invite from official corporate domain",
    },
    {
      label: 0 as const,
      text: "Humari company kabhi nahi maangti registration fee interview aur technical test ke baad selection",
    },
    {
      label: 0 as const,
      text: "Offer acceptance deadline 7 business days authorized signatory registered office cin bangalore",
    },
  ];

  const metrics = evaluateClassifierMetrics(validationSet);
  assert.ok(metrics.precision >= 0.85, `Expected precision >= 0.85, got ${metrics.precision}`);
  assert.ok(metrics.recall >= 0.85, `Expected recall >= 0.85, got ${metrics.recall}`);
  assert.ok(metrics.f1 >= 0.85, `Expected F1 >= 0.85, got ${metrics.f1}`);
});

test("ScannedPdfError preserves dedicated error name for automatic PDF OCR fallback", () => {
  const err = new ScannedPdfError("No selectable text in scanned PDF.");
  assert.equal(err.name, "ScannedPdfError");
  assert.ok(err instanceof Error);
  assert.match(err.message, /No selectable text/);
});

