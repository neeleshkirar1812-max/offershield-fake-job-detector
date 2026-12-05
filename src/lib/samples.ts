import type { InputType } from "./analyzer/types";

export interface SampleCase {
  id: string;
  label: string;
  badge: string;
  expectedRisk: "CRITICAL" | "HIGH" | "LOW";
  inputType: InputType;
  claimedCompany?: string;
  recruiterEmail?: string;
  jobTitle?: string;
  offeredSalary?: string;
  text: string;
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: "fake-tcs-offer",
    label: "Fake TCS Offer Letter (Registration Fee)",
    badge: "Scam • Offer Letter",
    expectedRisk: "CRITICAL",
    inputType: "OFFER_LETTER",
    claimedCompany: "TCS",
    recruiterEmail: "tcs.hr.onboarding2026@gmail.com",
    jobTitle: "Assistant System Engineer - Trainee",
    offeredSalary: "₹6.5 LPA",
    text: `OFFER LETTER OF APPOINTMENT
Tata Consultancy Services (TCS)
Date: 04/12/2026

Dear Candidate,

Congratulations!! We are pleased to offer you the position of Assistant System Engineer - Trainee based on direct selection from your resume with NO INTERVIEW required. Your annual package will be ₹6.5 LPA.

To confirm your joining slot and generate your Employee ID Card & Laptop Welcome Kit, you are required to pay a 100% refundable security deposit and registration fee of ₹2,450 via UPI / GPay / PhonePe to UPI ID: tcsverify.hr@okicici within 3 hours today before 6:00 PM.

Failure to pay within 3 hours will result in immediate cancellation of your offer letter and your seat will be allotted to the next candidate. Send your payment screenshot, Aadhaar card, PAN card, and bank passbook front page to our HR WhatsApp +91 9876543210 or email tcs.hr.onboarding2026@gmail.com.

Note: This is 100% genuine and govt approved hiring. Your deposit will be refunded in your first month salary.`,
  },
  {
    id: "spoofed-infosys-email",
    label: "Spoofed Infosys Email (Lookalike Domain + Laptop Fee)",
    badge: "Scam • Email Headers",
    expectedRisk: "CRITICAL",
    inputType: "EMAIL",
    claimedCompany: "Infosys",
    recruiterEmail: "hr@infosys-careers-india.xyz",
    jobTitle: "Software Developer (Fresher)",
    offeredSalary: "₹8.2 LPA",
    text: `From: "Infosys Talent Acquisition" <hr@infosys-careers-india.xyz>
Reply-To: infosyshiringdesk99@gmail.com
Subject: URGENT: Final Selection & Laptop Dispatch Confirmation - Infosys Limited
Authentication-Results: mx.mailguard.local; spf=fail smtp.mailfrom=infosys-careers-india.xyz; dkim=none

Dear Applicant,

Following our telephonic screening, you have been shortlisted for the Software Developer (Fresher) role at Infosys Limited with CTC ₹8.2 LPA.

Since this is a permanent Work From Home role, Infosys IT Asset Desk will courier a MacBook Pro to your address. Kindly transfer the mandatory laptop security deposit and background verification fee of ₹3,999 using our payment portal https://bit.ly/infy-kit-pay or scan QR code shared on Telegram @infy_hr_desk.

Last 2 slots remaining for December batch! Complete payment today to receive your official joining kit.`,
  },
  {
    id: "whatsapp-data-entry",
    label: "WhatsApp Work-From-Home Data Entry Trap",
    badge: "Scam • Job Post",
    expectedRisk: "CRITICAL",
    inputType: "JOB_POST",
    claimedCompany: "Amazon Flex Partners",
    jobTitle: "Work From Home Data Entry Operator",
    offeredSalary: "₹35,000/week",
    text: `URGENT HIRING!! 100% GENUINE WORK FROM HOME DATA ENTRY JOB!!

Earn ₹5,000 per day / ₹35,000 weekly working just 2 hours daily from your mobile phone!
No skills required, no interview, students, freshers, housewives anyone can earn!

Direct joining for Amazon Back-Office Copy Paste & Form Filling Project.
Fill registration form: https://forms.gle/fake-entry-portal-99
Registration fee ₹999 only (100% refundable after 1st project).
Message immediately on WhatsApp: https://wa.me/919123456780`,
  },
  {
    id: "telegram-task-scam",
    label: "Telegram Prepaid Review & Crypto Task Scam",
    badge: "Scam • Recruiter Profile",
    expectedRisk: "CRITICAL",
    inputType: "RECRUITER_PROFILE",
    claimedCompany: "Global Digital Marketing Agency",
    jobTitle: "Part-Time Social Media Evaluator",
    offeredSalary: "₹8,000/day",
    text: `Hi Fresher! I am Priya, Senior HR Recruiter.
We are hiring part-time remote evaluators for Google Maps review tasks and YouTube video like and subscribe tasks.
Earn ₹150 per task, ₹3,000 to ₹8,000 daily payout!
After 3 free tasks, unlock VIP prepaid merchant tasks with 30% bonus commission via USDT recharge on Binance.
Join my Telegram channel immediately: https://t.me/hr_priya_tasks_2026`,
  },
  {
    id: "legit-campus-offer",
    label: "Legitimate Campus SDE Offer Letter",
    badge: "Safe • Offer Letter",
    expectedRisk: "LOW",
    inputType: "OFFER_LETTER",
    claimedCompany: "Google",
    recruiterEmail: "campus-recruiting@google.com",
    jobTitle: "Software Engineer, University Graduate",
    offeredSalary: "₹24,00,000 per annum",
    text: `Google India Private Limited
Registered Office: No. 3, RMZ Infinity - Tower E, Old Madras Road, Bengaluru - 560016
CIN: U72900KA2003PTC033028
Reference No: GGL-IND-2026-84921

December 02, 2026

Dear Ananya Sharma,

Following your technical interviews and hiring committee review (coding rounds, system design, and behavioral HR discussion), we are delighted to offer you the full-time position of Software Engineer, University Graduate at Google India Private Limited.

Compensation & Terms of Employment:
- Fixed CTC: ₹18,50,000 per annum (Basic Pay, HRA, and Statutory Employer Provident Fund / Gratuity contributions)
- Performance Bonus Target: 15% annually
- Probation Period: 6 months from your Date of Joining (July 6, 2027)
- Notice Period: 60 days

Please review and electronically sign this offer via our official careers portal within 7 business days.
Note: Google never charges any registration fee, security deposit, or onboarding fee at any stage of recruitment.

Sincerely,
Rohan Kulkarni
Director, University Recruiting
campus-recruiting@google.com`,
  },
  {
    id: "legit-startup-post",
    label: "Legitimate Backend Engineer Job Post",
    badge: "Safe • Job Post",
    expectedRisk: "LOW",
    inputType: "JOB_POST",
    claimedCompany: "Razorpay",
    recruiterEmail: "careers@razorpay.com",
    jobTitle: "Backend Engineer I (0-1 Years)",
    offeredSalary: "₹16–20 LPA",
    text: `Backend Engineer I (Fresher / 0–1 Years Experience) — Bengaluru (Hybrid)
Apply via Greenhouse: https://boards.greenhouse.io/razorpay/jobs/5829104

About the Role:
We are looking for graduates passionate about distributed systems, Go/Java/Node.js microservices, and PostgreSQL.

Selection Process:
1. Online coding assessment (90 minutes)
2. Two technical interviews covering data structures, API design, and debugging
3. Engineering Manager & HR discussion

Compensation: ₹16–20 LPA (Fixed CTC + ESOPs + Health Insurance + EPF).
Important: We do not charge any fee at any stage of our hiring process. Official emails only originate from @razorpay.com.`,
  },
];
