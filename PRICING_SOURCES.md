# Pricing Sources

All token rates, prompt caching discounts, and batch API multipliers used in `src/lib/models.ts` were verified on **2026-12-15** against official provider pricing documentation.

## OpenAI
- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
- GPT-4o Legacy (`gpt-4o`): input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-15
- Prompt caching: read $0.40 (Astra) / $0.10 (Sol) / $0.01 (Luna) / $1.25 (GPT-4o) per 1M tokens (min 1,024-token prefix; write at 1.0x standard input for automatic caching) — https://openai.com/api/pricing/ — checked 2026-12-15
- Batch API: 50% flat discount on input and output tokens within a 24-hour completion window — https://openai.com/api/pricing/ — checked 2026-12-15

## Anthropic
- Claude Opus 5.5 (`claude-opus-5.5`): input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-15
- Claude Sonnet 5.5 (`claude-sonnet-5.5`): input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-15
- Claude Haiku 5.5 (`claude-haiku-5.5`, <=100k context): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-15
- Prompt caching: write 1.25x base input (5-min TTL) / read $0.20 (Opus 5.5), $0.10 (Sonnet 5.5), $0.01 (Haiku 5.5) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-15
- Batch API: 50% flat discount off standard input and output token prices — https://www.anthropic.com/pricing — checked 2026-12-15

## Google (Gemini)
- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
- Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
- Gemini 3.1 Flash-Lite (`gemini-3.1-flash-lite`): input $0.25 / output $1.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
- Prompt caching (Context Caching): read at 10% of base input ($0.40 / $0.15 / $0.025 per 1M tokens); write modeled at 1.0x input — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15
- Batch API: 50% flat discount on asynchronous 24-hour batch jobs — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-15

## Mistral AI
- Mistral Large 4 (`mistral-large-4`): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/platform/pricing — checked 2026-12-15
- Mistral Small 4 (`mistral-small-4`): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/platform/pricing — checked 2026-12-15
- Ministral 3 3B (`ministral-3-3b`): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/platform/pricing — checked 2026-12-15
- Prompt caching: read $0.07 (Large 4) / $0.015 (Small 4) per 1M tokens; Ministral 3 3B modeled without prefix caching — https://docs.mistral.ai/platform/pricing — checked 2026-12-15
- Batch API: 50% flat discount on asynchronous batch inference — https://docs.mistral.ai/platform/pricing — checked 2026-12-15

## DeepSeek
- DeepSeek V4 Pro (`deepseek-v4-pro`, peak rate): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
- DeepSeek V4.1 Flash (`deepseek-flash`, peak rate): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
- DeepSeek V4.1 Flash Off-Peak (`deepseek-flash-offpeak`, scheduled outside 01:00–04:00 & 06:00–10:00 UTC): input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
- Prompt caching: cache hit $0.044 (V4 Pro peak), $0.006 (Flash peak), $0.003 (Flash off-peak) per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15
- Off-Peak Async Window: 50% discount applied to peak rates when shifted to off-peak hours (modeled as batchDiscount = 0.50 on peak models and 0 on `deepseek-flash-offpeak` to avoid double-counting) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-15

## Together AI (Open-Weight Hosted)
- Llama 3.3 70B Instruct Turbo (`llama-3.3-70b-turbo`): input $1.04 / output $1.04 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-15
- Llama 4 Maverick 17B-128E (`llama-4-maverick`): input $0.27 / output $0.85 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-15
- Llama 3.2 3B Instruct (`llama-3.2-3b`): input $0.06 / output $0.06 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-15
- Prompt caching: not modeled on standard serverless Llama endpoints (`cachedInputPer1M: null`) — https://www.together.ai/pricing — checked 2026-12-15
- Batch API: 50% discount for asynchronous batch workloads — https://www.together.ai/pricing — checked 2026-12-15
