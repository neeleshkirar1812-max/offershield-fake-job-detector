import test from "node:test";
import assert from "node:assert/strict";
import { analyzeTextSync } from "../src/lib/analyzer/engine";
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

