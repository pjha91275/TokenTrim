# TokenTrim by Meterline

**TokenTrim** is a free, deterministic LLM API cost optimizer and lead-generation diagnostic built for engineering leads and founders scaling AI features. Describe your LLM workloads in plain English (or enter them manually) to see your current monthly bill, quality-matched model downgrades across six providers, prompt caching, batch pricing, routing, and Meterline committed-capacity savings—with a shareable public report URL and dynamic Open Graph card.

- **Live Deployed URL:** `[Add your Vercel URL after deployment, e.g. https://tokentrim.vercel.app]`
- **Demo Video (Loom / YouTube):** `[Add your 2-minute walkthrough video link before submission]`

## Screenshots

> Add 3+ production screenshots from your deployed Vercel URL under `docs/screenshots/` before final submission:
> - `docs/screenshots/01-intake-and-workload-form.png`
> - `docs/screenshots/02-results-dashboard-and-chart.png`
> - `docs/screenshots/03-shareable-public-report-og.png`

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
npx prisma generate
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Required / optional environment variables:
- `DATABASE_URL` — PostgreSQL connection string (Neon, Supabase, or Vercel Postgres). *If omitted locally, TokenTrim falls back to `.data/dev-store.json` so you can test end-to-end before provisioning Postgres.*
- `GEMINI_API_KEY` — Google Gemini API key (server-side only) for Plain-English intake. *If omitted, AI intake gracefully falls back to the manual workload editor.*
- `BREVO_API_KEY` — Brevo API key for transactional report link emails (`https://api.brevo.com/v3/smtp/email`). *If omitted locally, emails are simulated in server logs.*
- `BREVO_FROM_EMAIL` — Verified Brevo sender address (e.g. `TokenTrim <reports@yourdomain.com>`).
- `NEXT_PUBLIC_APP_URL` — Canonical public base URL for links and Open Graph metadata.
- `DAILY_LLM_SPEND_CAP_USD` — Daily LLM safety cap in USD (defaults to `2.00`, hard-clamped `<= 5.00` in code).

### 3. Push Database Schema & Run Locally
```bash
npx prisma db push
npm run dev
```

Open `http://localhost:3000`.

### 4. Verify Lint, Types, and Tests
```bash
npm run lint
npm run typecheck
npm test
```

### 5. Deploy to Vercel
1. Push this repository to GitHub.
2. Import the repository in Vercel and provision a Neon or Supabase Postgres database.
3. Add `DATABASE_URL`, `GEMINI_API_KEY`, `BREVO_API_KEY`, `BREVO_FROM_EMAIL`, and `DAILY_LLM_SPEND_CAP_USD=2.00` in Vercel Project Settings -> Environment Variables.
4. Run `npx prisma db push` against production `DATABASE_URL`, then trigger a production deploy (`npm run build` runs `prisma generate && next build`).

---

## Decisions (5 Key Trade-offs)

1. **Sequential Deterministic Cost Pipeline vs. Additive Percentages:** Adding downgrade, caching, and batch percentages independently can claim >100% savings. We execute levers in strict sequence (`Downgrade -> Prompt Caching on recommended model -> Batch -> Routing -> Meterline 20%`) so every dollar saved is mathematically non-overlapping, even though headline savings look slightly more conservative.
2. **Gemini AI Strictly Scoped to Intake Parsing:** LLMs are great at extracting `"40k chats a month, long system prompt"` into JSON and terrible at reliable pricing arithmetic. Restricting AI to `POST /api/intake` with Zod validation, amber `"Inferred"` review badges, and an explicit manual fallback keeps all cost math deterministic and testable.
3. **Bespoke Accessible SVG/CSS Charts vs. Heavy Charting Libraries:** Recharts adds ~150KB+ client JS and `ResizeObserver` layout shifts on Next.js App Router mobile loads. Building a lightweight tabular-numeral bar/stacked chart (`SavingsChart.tsx`) keeps the bundle small for mobile Lighthouse Performance (>=85) and full ARIA screen-reader accessibility (>=90).
4. **Separated `Report` and `Lead` Tables in Prisma:** Storing email/company in a separate `Lead` table rather than columns on `Report` ensures public `/r/[id]` pages and `opengraph-image.tsx` never select or serialize PII by accident—trading one extra relation insert for structural privacy.
5. **Local JSON Fallback When `DATABASE_URL` Is Unset:** Requiring a live Postgres server just to boot `localhost:3000` slows local testing and CI. Falling back to `.data/dev-store.json` only when `DATABASE_URL` is absent makes local verification instant while keeping PostgreSQL + Prisma as the production backend.
