/**
 * Pure-TypeScript Multinomial Naive Bayes text classifier
 * trained over balanced Indian/Hinglish and global job-scam vs. legitimate recruitment corpora.
 * Runs synchronously with zero runtime binary dependencies.
 */

export interface TrainingExample {
  text: string;
  label: 0 | 1; // 1 = scam, 0 = legitimate
}

export interface ClassificationMetrics {
  total: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
}

const CORPUS: TrainingExample[] = [
  // Scam examples (label = 1)
  {
    label: 1,
    text: "congratulations selected without interview pay registration fee refundable security deposit upi gpay phonepe within hours confirm offer letter",
  },
  {
    label: 1,
    text: "fees jama karo paise bhejo bina interview direct joining whatsapp telegram only aadhaar pan bank details otp screenshot bhejo",
  },
  {
    label: 1,
    text: "laptop macbook security deposit welcome kit fee training charges document verification bgv fee id card charge transfer immediately",
  },
  {
    label: 1,
    text: "work from home data entry copy paste typing job earn 5000 daily weekly mobile se kaam ghar baithe no skills required",
  },
  {
    label: 1,
    text: "youtube like subscribe google maps review rating task prepaid vip merchant task usdt binance recharge commission money mule",
  },
  {
    label: 1,
    text: "hr gmail yahoo outlook rediffmail urgent last 2 seats remaining seat cancel ho jayegi pay today before 5 pm 100 percent genuine govt approved",
  },
  {
    label: 1,
    text: "congratualtions salery oppertunity verfication documnts appointmnt refunable registartion dear candidate direct selection resume",
  },
  {
    label: 1,
    text: "tcs infosys wipro accenture cognizant capgemini campus offer letter pay 1999 portal activation charge refundable first salary",
  },
  {
    label: 1,
    text: "airline airport ground staff cabin crew indigo air india direct interview call letter pay uniform id gate pass fee today",
  },
  {
    label: 1,
    text: "railway govt vacancy sarkari naukri offline form processing charge deposit immediately before deadline confirmed joining",
  },
  {
    label: 1,
    text: "housewives students freshers 10th pass 12th pass anyone can earn 40000 per week form filling sms sending work from home",
  },
  {
    label: 1,
    text: "send cancelled cheque bank passbook photo atm pin cvv otp pan card aadhar card for instant payroll verification",
  },
  {
    label: 1,
    text: "telegram id @hrdesk whatsapp only direct joining without technical round instant offer letter generated within 10 minutes",
  },
  {
    label: 1,
    text: "pay via scan qr code phonepe number share utr transaction id payment screenshot to unlock training credentials",
  },
  {
    label: 1,
    text: "r e g i s t r a t i o n f e e s e c u r i t y d e p o s i t mandatory file opening charge failure to pay offer revoked",
  },
  {
    label: 1,
    text: "amazon flipkart ecommerce rating order grabbing task recharge wallet 1000 earn 3500 commission crypto arbitrage",
  },
  {
    label: 1,
    text: "aaj hi pay karo jaldi jama karo seat allotted to next candidate slot book karne ke liye 1500 rupaye bhejo",
  },
  {
    label: 1,
    text: "ghar baithe rozana 3000 se 8000 kamaye bina kisi interview ke seedha company kit bheja jayega courier charge do",
  },
  {
    label: 1,
    text: "dear job seeker greeting from hcl careers desk gmail com please submit 2450 refundable caution money before evening",
  },
  {
    label: 1,
    text: "receive company funds in your personal bank account forward commission earn 5 percent easy remote finance coordinator",
  },
  {
    label: 1,
    text: "mandatory iso certification course fee buy certification link before onboarding otherwise disqualification from drive",
  },
  {
    label: 1,
    text: "bit ly tinyurl cutt ly portal login pay medical test charge background verification fee 999 only",
  },
  {
    label: 1,
    text: "no interview required selected directly based on resume high package 18 lpa fresher non tech support urgent join today",
  },
  {
    label: 1,
    text: "google form docs google com forms fill bank details pay refundable token amount 499 confirm offer",
  },
  {
    label: 1,
    text: "100 percent job guarantee placement assurance bond deposit money before joining day",
  },
  {
    label: 1,
    text: "medical verification fee police clearance fee stamp paper charge pay online gpay to hr executive",
  },
  {
    label: 1,
    text: "vip task group telegram channel daily bonus salary 4500 per day part time 1 to 2 hours only",
  },
  {
    label: 1,
    text: "your offer expires today at 5 pm pay remaining kit amount to activate employee portal login",
  },

  // Legitimate examples (label = 0)
  {
    label: 0,
    text: "following technical interviews coding assessment system design panel discussion we are pleased to offer full time software engineer role",
  },
  {
    label: 0,
    text: "never charges any registration fee security deposit or onboarding payment at any stage of recruitment official corporate careers portal",
  },
  {
    label: 0,
    text: "fixed ctc basic pay hra provident fund epf gratuity probation period 6 months notice period 60 days registered office cin",
  },
  {
    label: 0,
    text: "apply via greenhouse lever workday careers portal online coding round algorithmic problem solving distributed systems postgresql",
  },
  {
    label: 0,
    text: "campus placement training and placement cell aptitude test technical interview hr discussion microsoft teams invite",
  },
  {
    label: 0,
    text: "internship stipend per month duration 6 months react typescript unit testing code review engineering mentor",
  },
  {
    label: 0,
    text: "beware of fake job offers company does not charge any fee or require money transfer from applicants at any stage",
  },
  {
    label: 0,
    text: "role data analyst requirements sql python statistics bachelor degree btech 2 rounds live video interview",
  },
  {
    label: 0,
    text: "we regret to inform shortlisted candidates will receive official microsoft teams calendar invite from @infosys.com",
  },
  {
    label: 0,
    text: "background verification initiated via third party portal after written offer acceptance no payment required from candidate",
  },
  {
    label: 0,
    text: "employer provident fund contribution medical insurance coverage paid annual leave maternity leave work hours",
  },
  {
    label: 0,
    text: "subject interview confirmation software developer round 2 hiring manager zoom link attached careers portal",
  },
  {
    label: 0,
    text: "annual compensation breakdown variable bonus performance appraisal stock options esop vesting schedule 4 years",
  },
  {
    label: 0,
    text: "non disclosure confidentiality agreement intellectual property assignment clause standard employment terms",
  },
  {
    label: 0,
    text: "reporting manager engineering director onboarding orientation session first week it laptop shipped directly after joining",
  },
  {
    label: 0,
    text: "graduate engineer trainee program classroom training salaried from day one zero bond zero upfront fee",
  },
  {
    label: 0,
    text: "product manager role cross functional collaboration roadmap prioritization agile sprint planning stakeholders",
  },
  {
    label: 0,
    text: "qa automation engineer playwright cypress jest continuous integration github actions pull request review",
  },
  {
    label: 0,
    text: "full stack engineer nextjs typescript nodejs rest api graphql cloud architecture docker kubernetes deployment",
  },
  {
    label: 0,
    text: "humari company kabhi nahi maangti koi bhi registration fee ya joining paisa interview aur coding test ke baad hi selection hota hai",
  },
  {
    label: 0,
    text: "authorized signatory human resources director corporate identity number cin registered office bangalore karnataka india",
  },
  {
    label: 0,
    text: "relocation assistance reimbursed through payroll receipts policy submitted in workday employee portal after joining",
  },
  {
    label: 0,
    text: "salary 8.5 lpa to 12 lpa commensurate with experience bachelor degree computer science strong data structures algorithms",
  },
  {
    label: 0,
    text: "reference number ref tcs 2026 offer acceptance deadline within 7 business days review all clauses carefully",
  },
  {
    label: 0,
    text: "customer support associate rotational shifts communication assessment voice round hr round official offer letter",
  },
  {
    label: 0,
    text: "ui ux designer portfolio review figma design critique design systems accessibility typography usability testing",
  },
  {
    label: 0,
    text: "devops site reliability engineer terraform aws cloud monitoring prometheus incident response postmortem",
  },
  {
    label: 0,
    text: "please verify offer authenticity using our official candidate portal nextstep tcs com never trust unverified third parties",
  },
];

function tokenize(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9₹]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  const tokens: string[] = [...words];
  for (let i = 0; i < words.length - 1; i++) {
    tokens.push(`${words[i]}_${words[i + 1]}`);
  }
  return tokens;
}

class NaiveBayesClassifier {
  private vocab = new Set<string>();
  private scamCounts = new Map<string, number>();
  private legitCounts = new Map<string, number>();
  private totalScamTokens = 0;
  private totalLegitTokens = 0;
  private scamDocs = 0;
  private legitDocs = 0;

  constructor(examples: TrainingExample[]) {
    for (const ex of examples) {
      const tokens = tokenize(ex.text);
      if (ex.label === 1) {
        this.scamDocs += 1;
        for (const t of tokens) {
          this.vocab.add(t);
          this.scamCounts.set(t, (this.scamCounts.get(t) || 0) + 1);
          this.totalScamTokens += 1;
        }
      } else {
        this.legitDocs += 1;
        for (const t of tokens) {
          this.vocab.add(t);
          this.legitCounts.set(t, (this.legitCounts.get(t) || 0) + 1);
          this.totalLegitTokens += 1;
        }
      }
    }
  }

  predictScamProbability(text: string): number {
    const tokens = tokenize(text);
    if (tokens.length === 0) return 0.5;

    const vocabSize = Math.max(1, this.vocab.size);
    const totalDocs = this.scamDocs + this.legitDocs;
    let logScam = Math.log(this.scamDocs / totalDocs);
    let logLegit = Math.log(this.legitDocs / totalDocs);

    const uniqueTokens = Array.from(new Set(tokens));
    for (const t of uniqueTokens) {
      if (!this.vocab.has(t)) continue;
      const pScam =
        ((this.scamCounts.get(t) || 0) + 1) / (this.totalScamTokens + vocabSize);
      const pLegit =
        ((this.legitCounts.get(t) || 0) + 1) / (this.totalLegitTokens + vocabSize);
      logScam += Math.log(pScam);
      logLegit += Math.log(pLegit);
    }

    const diff = logScam - logLegit;
    const clampedDiff = Math.max(-20, Math.min(20, diff));
    const prob = 1 / (1 + Math.exp(-clampedDiff));
    return Number(prob.toFixed(4));
  }
}

const CLASSIFIER = new NaiveBayesClassifier(CORPUS);

export function classifyJobTextProbability(text: string): number {
  return CLASSIFIER.predictScamProbability(text);
}

export function evaluateClassifierMetrics(
  dataset: TrainingExample[],
  threshold = 0.65
): ClassificationMetrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (const row of dataset) {
    const pred = classifyJobTextProbability(row.text) >= threshold ? 1 : 0;
    if (row.label === 1 && pred === 1) tp += 1;
    else if (row.label === 0 && pred === 1) fp += 1;
    else if (row.label === 0 && pred === 0) tn += 1;
    else fn += 1;
  }

  const total = dataset.length;
  const accuracy = total ? Number(((tp + tn) / total).toFixed(4)) : 0;
  const precision = tp + fp ? Number((tp / (tp + fp)).toFixed(4)) : 0;
  const recall = tp + fn ? Number((tp / (tp + fn)).toFixed(4)) : 0;
  const f1 =
    precision + recall
      ? Number(((2 * precision * recall) / (precision + recall)).toFixed(4))
      : 0;

  return { total, tp, fp, tn, fn, accuracy, precision, recall, f1 };
}
