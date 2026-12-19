# Product & Growth Metrics

Because TokenTrim is a diagnostic lead-generation tool that engineering teams run quarterly or after a surprise invoice—not a daily productivity app—**Daily Active Users (DAU) is the wrong metric**. Optimizing for DAU would push us toward gimmicks rather than accurate, high-intent cost audits.

## North Star Metric
**Qualified High-Savings Reports Saved per Week (`QSR/week`)**: Number of unique audits saved with an email where total identified savings exceed **$1,000/month** (or the user explicitly requests a Meterline call).
- **Why:** This single metric captures both sides of the marketplace value exchange—the tool delivered genuine, non-trivial value to a real engineering team, AND that team matches Meterline's commercial ICP.

## 3 Input Metrics That Drive the North Star
1. **Intake-to-Calculation Completion Rate (%):** Percentage of visitors who start either the plain-English intake or manual workload form and click *Calculate Cost Breakdown*. Measures friction in token/volume entry and AI intake reliability.
2. **Audit-to-Email Save Conversion Rate (%):** Percentage of completed audits (specifically in the `>$50/mo` savings tier) that result in a submitted email to save/share the report. Measures trust in the deterministic numbers and perceived value of the output.
3. **Report Share / Viral Coefficient (`k-factor` on `/r/[id]`):** Average number of new audit starts triggered from shared `/r/[id]` public links and social OG previews per saved report.

## What We Would Instrument First
Before adding complex analytics, instrument **4 server/edge events** (zero third-party tracking bloat to preserve Lighthouse >= 85):
1. `intake_parsed` (success vs. fallback reason: timeout / schema_fail / cap_hit / ai_off)
2. `audit_calculated` (tier classification: `high_savings` | `moderate_savings` | `already_lean`, workload line count)
3. `report_saved` (intent: `save_report` | `book_meterline_call` | `price_drop_alert`, savings band)
4. `public_report_viewed` (visits to `/r/[id]` and clicks on "Audit Your Stack" CTA).

## What Number Would Make Us Change Direction
- **Trigger 1 — Intake-to-Calculation < 25% after 200 visitors:** Means token/volume inputs are still intimidating or AI fallback is firing too often -> **Pivot:** add one-click billing CSV upload (OpenAI/Anthropic usage export) as the primary intake path instead of manual sliders.
- **Trigger 2 — High-Savings (`>$1k/mo`) Email Save Rate < 10% across 100+ qualifying audits:** Means engineers like the free numbers but don't trust Meterline enough to hand over their email -> **Pivot:** let users generate an anonymous `/r/[id]` link immediately without email and gate *price-change alerts* + *15-min routing architecture review* behind email instead.
