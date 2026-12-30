# OfferShield — Fake Job Offer & Scam Detector

A forensic web tool built for freshers and job seekers to analyze **job posts, emails (with headers), offer letters (PDF/DOCX/EML/Text), and recruiter profiles** for recruitment scam patterns and produce an explainable **0–100 Risk Score**.

## Key Capabilities

- **7-Axis Scam Detection Engine (`src/lib/analyzer/`)**:
  1. **Fee & Payment Coercion**: Registration fees, "refundable" security deposits, laptop/welcome-kit fees, BGV charges, and UPI/QR/crypto requests (with negation-context filtering so zero-fee disclaimers do not cause false positives).
  2. **Identity & Domain Spoofing**: Free webmail spoofing (`@gmail.com` pretending to be MNC HR), lookalike/typosquatted domains via Levenshtein similarity across 30+ major employers, suspicious TLDs (`.xyz`, `.top`, `.click`), and email header forensics (`Reply-To` mismatch, SPF/DKIM/DMARC failure, display-name spoofing).
  3. **Off-Platform & Process Risk**: Redirects to WhatsApp/Telegram, no-interview/instant offers, shortened URLs, and unofficial Google Form KYC collectors.
  4. **Urgency & Pressure Tactics**: Artificial 2-hour/same-day payment deadlines and "100% genuine / govt-approved" overcompensation phrases.
  5. **Unrealistic Compensation Claims**: Daily/weekly WFH typing/data-entry traps and high salaries with "no experience/skills required".
  6. **Offer Letter Forensics**: Generic salutations (`Dear Candidate`), missing CIN/registered office/reference IDs, leftover placeholders, and upfront Aadhaar/PAN/bank passbook demands.
  7. **Task, Crypto & Money Mule Traps**: Prepaid merchant/review rating tasks and bank-account payment forwarding schemes.
- **Live DNS & RDAP Domain Forensics (`src/lib/forensics.ts`)**: Checks MX mail servers, SPF, DMARC, and RDAP registration age for extracted recruiter domains.
- **Document & URL Extraction (`src/lib/extractors.ts`)**: Upload `.pdf`, `.docx`, `.eml`, or `.txt` files or import public job posting URLs (with SSRF private-IP protection).
- **Interactive Evidence Highlighting & Printable Reports**: Highlights offending clauses directly inside the submitted text, links each span to its rule explanation, generates a copyable verification reply, and exports JSON or print-friendly PDFs.
- **Threat Registry, History & Analytics**: PostgreSQL + Prisma persistence for saved scan history (`/history`), domain verification & community-reported scammer registry (`/verify`), fresher scam playbook (`/scam-patterns`), and threat telemetry (`/analytics`).

## Quick Start

1. Create a dedicated local PostgreSQL database named `offershield_dev`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your local PostgreSQL connection string.
3. Run:

```bash
npm install
npm run db:generate
npm run db:migrate:dev
npm run dev
```

Open `http://localhost:3002`.

The migration creates the schema only. It does not add sample records. To explicitly load development/demo data into your local database, run `npm run seed` yourself. Do not run the seed script against production unless its contents have been reviewed and the action is intentional.

## Database Migrations

- Schema changes must be represented by a committed directory under `prisma/migrations/`.
- Use `npm run db:migrate:dev` only against a disposable/local development database to create and apply migrations.
- Use `npm run db:migrate:deploy` to apply already-committed migrations to a deliberately selected database.
- Check migration state with `npm run db:status`.
- Render's build command runs `prisma migrate deploy`; it does not run `db push` and does not seed records.
- Never point local migration commands at an unknown or production database. Back up and verify the target before any production migration.

## Tests & Build Verification

```bash
npm test
npm run lint
npm run build
```
