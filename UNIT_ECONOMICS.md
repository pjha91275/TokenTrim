# Unit Economics

## What a Converted Customer Is Worth to Meterline
Meterline sells committed-use LLM API capacity at a **20% discount off list price** and runs a managed routing gateway. Because Meterline aggregates volume across customers, assume Meterline purchases committed provider capacity / wholesale throughput at an effective **30–32% discount** off list and passes **20%** to the customer, yielding a **~12% gross margin on routed list spend** (plus routing SaaS value).

- **Target ICP average unoptimised spend:** $8,000/month ($96,000/year).
- **Post-self-serve optimisation spend (after downgrade/caching/batch):** ~$3,500/month list equivalent.
- **Meterline customer bill (20% off remaining spend):** $2,800/month = **$33,600/year ACV**.
- **Annual Gross Margin per Customer (at ~12% net take on $33,600 ACV, or 15% blended with enterprise routing fees):** **~$4,500 – $5,040/year gross profit** per customer.
- **Assumed Net Retention / Lifetime:** 24-month average tenure (with expansion as token volume grows ~30% YoY) -> **LTV ≈ $9,500 gross profit** per converted customer.

## Customer Acquisition Cost (CAC) by GTM Channel
All Week-1 to Month-1 GTM channels are organic/founder-led, priced using loaded engineering/founder time ($75/hr):
1. **Hacker News / X Launch & Teardown Post:** 12 hours founder effort ($900) -> yields ~100 audits, ~20 leads, ~2 customers -> **$450 CAC**.
2. **Community Seeding (MLOps Slack / Discords):** 8 hours/month ($600) -> yields ~40 audits, ~12 leads, ~1.5 customers -> **$400 CAC**.
3. **Newsletter Placements + Outbound Audit Links:** 10 hours/month ($750) -> yields ~60 audits, ~18 leads, ~2 customers -> **$375 CAC**.
4. **Meterline Benchmark Report (Proprietary Channel):** 16 hours/quarter ($1,200) -> amortized $400/mo -> yields ~120 audits, ~30 leads, ~3 customers -> **$133 CAC** once flywheel runs.

**Blended Organic CAC:** **~$320 – $420** (yielding an **LTV:CAC ratio > 20:1** and <2-month CAC payback). Even adding a 15-min AE/solutions call ($60 loaded) keeps fully burdened CAC under **$500**.

## Funnel Conversion Rates Required for Profitability
Working backward from 100 TokenTrim audits/month:
- **Audit -> Email Lead Capture:** **25%** (25 leads/month).
- **High-Savings Qualification (`>$1,000/mo` savings):** **40%** of leads (10 qualified leads/month).
- **Qualified Lead -> Booked Meterline Call:** **40%** (4 calls/month).
- **Booked Call -> Paying Customer:** **25%** (1 new customer/month per 100 audits = **1.0% end-to-end audit-to-customer conversion**).

At **$33,600 ACV** (~$4,500/yr gross profit), even **0.2% audit-to-customer conversion** (1 customer per 500 audits) generates $4,500 gross profit against ~$1,500–$2,000 total monthly acquisition cost—comfortably profitable.

## What Must Be True to Drive $1M ARR in 18 Months
- **$1,000,000 ARR** at **$33,600 average ACV** requires **~30 active paying customers** (or ~25 customers if average ACV scales to $40k with usage growth).
- At **1.0% audit-to-customer conversion**, 30 customers require **3,000 completed audits** over 18 months (**~167 audits/month**, ~5–6/day).
- At **0.5% conversion** (more conservative), Meterline needs **6,000 completed audits** (**~335/month**).
- **Three operational truths required:**
  1. Shareable `/r/[id]` reports must drive at least a **1.15x referral loop** (15% of reports shared in Slack/X bring a new auditor).
  2. Meterline's gateway must honor the **20% committed discount** without adding >80ms P95 latency so trial customers don't churn in month 1.
  3. At least **35% of auditors** must have >$1,000/mo savings so the sales pipeline stays focused on viable B2B accounts rather than hobbyists.
