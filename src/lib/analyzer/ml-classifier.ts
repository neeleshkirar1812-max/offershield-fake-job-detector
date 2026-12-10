/**
 * Lightweight pure-TypeScript Multinomial Naive Bayes text classifier
 * trained over Indian/Hinglish and global job-scam vs. legitimate recruitment corpora.
 * Runs 100% synchronously in Node.js with zero external runtime dependencies.
 */

interface TrainingExample {
  text: string;
  label: 0 | 1; // 1 = scam, 0 = legitimate
}

const CORPUS: TrainingExample[] = [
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
