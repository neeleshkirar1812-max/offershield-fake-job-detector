import { PrismaClient } from "@prisma/client";
import { analyzeTextSync } from "../src/lib/analyzer/engine";
import { SAMPLE_CASES } from "../src/lib/samples";

const prisma = new PrismaClient();

const EXTRA_HISTORICAL_SCANS = [
  {
    inputType: "OFFER_LETTER" as const,
    claimedCompany: "Wipro",
    recruiterEmail: "wipro.fresher.desk@yahoo.com",
    jobTitle: "Project Engineer",
    offeredSalary: "₹4.8 LPA",
    text: `OFFER OF APPOINTMENT — WIPRO LIMITED
Dear Candidate,
You are selected directly without any interview for Project Engineer (₹4.8 LPA).
Please transfer ₹1,850 towards mandatory background verification fee and ID card charges via PhonePe to +91 9811122334 within 4 hours today, failing which your offer will be revoked.
Send Aadhaar, PAN card, and bank passbook copy to wipro.fresher.desk@yahoo.com.`,
    userFeedback: "CONFIRMED_SCAM",
  },
  {
    inputType: "EMAIL" as const,
    claimedCompany: "Deloitte",
    recruiterEmail: "onboarding@deloitte-india-jobs.top",
    jobTitle: "Associate Analyst",
    offeredSalary: "₹7.5 LPA",
    text: `From: "Deloitte HR Team" <onboarding@deloitte-india-jobs.top>
Reply-To: deloittehr.verify@gmail.com
Subject: Mandatory Laptop Deposit & Joining Confirmation

Dear Applicant,
Congratulations on clearing our chat assessment. Before joining, pay a refundable security deposit of ₹4,500 for laptop shipping via UPI QR code.
Limited seats remaining—complete payment before 5 PM today!`,
    userFeedback: "CONFIRMED_SCAM",
  },
  {
    inputType: "JOB_POST" as const,
    claimedCompany: "Infosys",
    recruiterEmail: "talent@infosys.com",
    jobTitle: "Systems Engineer (Campus 2026)",
    offeredSalary: "₹3.6–5.0 LPA",
    text: `Infosys Campus Recruitment — Systems Engineer
Apply officially via https://careers.infosys.com or InfyTQ portal.
Selection stages: Online technical assessment followed by technical and HR panel interviews.
Note: Infosys does not charge any registration fee, training fee, or security deposit at any stage of hiring.`,
    userFeedback: "LEGITIMATE",
  },
];

const SEED_COMMUNITY_REPORTS = [
  {
    reportedEntity: "tcs.hr.onboarding2026@gmail.com",
    entityType: "EMAIL",
    impersonatedBrand: "Tata Consultancy Services (TCS)",
    feeDemanded: "₹2,450",
    notes: "Sends fake TCS offer PDFs asking for ₹2,450 refundable ID card & laptop deposit via UPI.",
    reportCount: 19,
  },
  {
    reportedEntity: "tcsverify.hr@okicici",
    entityType: "UPI",
    impersonatedBrand: "Tata Consultancy Services (TCS)",
    feeDemanded: "₹2,450",
    notes: "UPI handle used to collect fraudulent registration deposits from freshers.",
    reportCount: 14,
  },
  {
    reportedEntity: "infosys-careers-india.xyz",
    entityType: "DOMAIN",
    impersonatedBrand: "Infosys",
    feeDemanded: "₹3,999",
    notes: "Lookalike domain collecting MacBook security deposits and BGV charges.",
    reportCount: 27,
  },
  {
    reportedEntity: "deloitte-india-jobs.top",
    entityType: "DOMAIN",
    impersonatedBrand: "Deloitte",
    feeDemanded: "₹4,500",
    notes: "Spoofs Deloitte branding with urgent laptop courier deposit demands.",
    reportCount: 11,
  },
  {
    reportedEntity: "https://t.me/hr_priya_tasks_2026",
    entityType: "TELEGRAM",
    impersonatedBrand: "Global Digital Marketing Agency",
    feeDemanded: "USDT Prepaid Tasks",
    notes: "YouTube like/Google Maps review bait escalating to prepaid USDT merchant tasks.",
    reportCount: 33,
  },
  {
    reportedEntity: "+91 9876543210",
    entityType: "PHONE",
    impersonatedBrand: "Multiple IT Companies",
    feeDemanded: "₹1,500 - ₹3,000",
    notes: "WhatsApp recruiter requesting Aadhaar/PAN and GPay screenshots.",
    reportCount: 9,
  },
  {
    reportedEntity: "wipro.fresher.desk@yahoo.com",
    entityType: "EMAIL",
    impersonatedBrand: "Wipro",
    feeDemanded: "₹1,850",
    notes: "Uses free Yahoo account claiming direct Wipro Project Engineer selection.",
    reportCount: 12,
  },
  {
    reportedEntity: "hr-accenture-onboarding.online",
    entityType: "DOMAIN",
    impersonatedBrand: "Accenture",
    feeDemanded: "₹2,200",
    notes: "Fake portal soliciting documentation processing fees before joining.",
    reportCount: 8,
  },
];

async function main() {
  await prisma.jobScan.deleteMany({ where: { isSample: true } });
  const existingCount = await prisma.jobScan.count();
  if (existingCount === 0) {
    for (const sample of SAMPLE_CASES) {
      const analysis = analyzeTextSync({
        text: sample.text,
        inputType: sample.inputType,
        claimedCompany: sample.claimedCompany,
        recruiterEmail: sample.recruiterEmail,
        jobTitle: sample.jobTitle,
        offeredSalary: sample.offeredSalary,
      });

      await prisma.jobScan.create({
        data: {
          inputType: analysis.detectedInputType,
          title: sample.label,
          claimedCompany: analysis.resolvedCompany,
          recruiterEmail: analysis.resolvedEmail,
          recruiterDomain: analysis.resolvedDomain,
          jobTitle: analysis.resolvedJobTitle,
          offeredSalary: analysis.resolvedSalary,
          rawText: sample.text,
          riskScore: analysis.riskScore,
          riskLevel: analysis.riskLevel,
          verdictSummary: analysis.verdictSummary,
          categoryScores: JSON.stringify(analysis.categoryScores),
          findings: JSON.stringify(analysis.findings),
          positiveSignals: JSON.stringify(analysis.positiveSignals),
          entities: JSON.stringify(analysis.entities),
          domainIntel: JSON.stringify(analysis.domainIntel),
          recommendations: JSON.stringify(analysis.recommendations),
          isSample: true,
          userFeedback:
            sample.expectedRisk === "LOW" ? "LEGITIMATE" : "CONFIRMED_SCAM",
        },
      });
    }

    for (const extra of EXTRA_HISTORICAL_SCANS) {
      const analysis = analyzeTextSync({
        text: extra.text,
        inputType: extra.inputType,
        claimedCompany: extra.claimedCompany,
        recruiterEmail: extra.recruiterEmail,
        jobTitle: extra.jobTitle,
        offeredSalary: extra.offeredSalary,
      });

      await prisma.jobScan.create({
        data: {
          inputType: analysis.detectedInputType,
          title: analysis.suggestedTitle,
          claimedCompany: analysis.resolvedCompany,
          recruiterEmail: analysis.resolvedEmail,
          recruiterDomain: analysis.resolvedDomain,
          jobTitle: analysis.resolvedJobTitle,
          offeredSalary: analysis.resolvedSalary,
          rawText: extra.text,
          riskScore: analysis.riskScore,
          riskLevel: analysis.riskLevel,
          verdictSummary: analysis.verdictSummary,
          categoryScores: JSON.stringify(analysis.categoryScores),
          findings: JSON.stringify(analysis.findings),
          positiveSignals: JSON.stringify(analysis.positiveSignals),
          entities: JSON.stringify(analysis.entities),
          domainIntel: JSON.stringify(analysis.domainIntel),
          recommendations: JSON.stringify(analysis.recommendations),
          isSample: true,
          userFeedback: extra.userFeedback,
        },
      });
    }
  }

  for (const report of SEED_COMMUNITY_REPORTS) {
    await prisma.communityReport.upsert({
      where: { reportedEntity: report.reportedEntity },
      update: {},
      create: report,
    });
  }

  console.log("Seeded OfferShield threat intelligence & sample scans.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
