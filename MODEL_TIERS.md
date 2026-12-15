# Model Quality Tiers per Task Type

TokenTrim maps every model into one of four task-specific tiers (`frontier`, `strong`, `economy`, `unsuitable`) rather than a single global score. A 3B model that is completely viable for ticket tagging can silently break a multi-step coding agent—per-task tiers enforce that guardrail deterministically.

## Public Sources & Benchmarks Referenced
- **Artificial Analysis LLM Leaderboard & Intelligence Index** (composite coding, reasoning, math, speed, and cost-per-task): https://artificialanalysis.ai/leaderboards/models
- **LMArena / LMSYS Chatbot Arena** (human preference Elo for chat, instruction following, and coding): https://lmarena.ai/
- **SWE-bench Verified** (real-world GitHub issue resolution for `code_generation` & `agentic_multistep`): https://www.swebench.com/
- **Provider Model Cards & Capabilities Docs**:
  - OpenAI Models: https://platform.openai.com/docs/models
  - Anthropic Claude Models: https://docs.anthropic.com/en/docs/about-claude/models
  - Google Gemini Models: https://ai.google.dev/gemini-api/docs/models
  - Mistral Models: https://docs.mistral.ai/getting-started/models/models_overview/
  - DeepSeek API Models: https://api-docs.deepseek.com/
  - Together AI Serverless Catalog: https://docs.together.ai/docs/serverless-models

---

## Tier Matrix by Task Type

### 1. `chat` (Interactive Support & Assistant)
- **Frontier:** `gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-carbon`, `deepseek-v4-pro` (Top LMArena Elo & Artificial Analysis Intelligence Index cluster)
- **Strong:** `gpt-6.2-sol`, `claude-sonnet-5.5`, `gemini-4-hydrogen`, `mistral-large-4`, `deepseek-flash`, `llama-3.3-70b-turbo`, `llama-4-maverick`, `gpt-4o` (High conversational quality at 2–10x lower cost)
- **Economy:** `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash-offpeak` (Fast, coherent for scripted/FAQ support turns)
- **Unsuitable:** `ministral-3-3b`, `llama-3.2-3b` (3B parameter models lose multi-turn nuance and instruction adherence)

### 2. `classification_extraction` (Ticket Tagging, JSON Extraction, Routing)
- **Frontier:** `gpt-6.3-astra`, `gpt-6.2-sol`, `claude-opus-5.5`, `claude-sonnet-5.5`, `gemini-4-carbon`, `gemini-4-hydrogen`, `mistral-large-4`, `deepseek-v4-pro`, `deepseek-flash`, `llama-3.3-70b-turbo`
- **Strong:** `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash-offpeak`, `llama-4-maverick`, `gpt-4o`
- **Economy:** `ministral-3-3b`, `llama-3.2-3b` (Structured short-label tasks saturate quickly; 3B models perform reliably when schemas are constrained)
- **Unsuitable:** None

### 3. `summarisation` (Document Digests, Call Notes, Email Rollups)
- **Frontier:** `gpt-6.3-astra`, `claude-opus-5.5`, `claude-sonnet-5.5`, `gemini-4-carbon`, `gemini-4-hydrogen`, `deepseek-v4-pro` (1M context Gemini/DeepSeek variants shine on long-doc synthesis)
- **Strong:** `gpt-6.2-sol`, `mistral-large-4`, `deepseek-flash`, `llama-3.3-70b-turbo`, `llama-4-maverick`, `gpt-4o`
- **Economy:** `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `ministral-3-3b`, `deepseek-flash-offpeak`, `llama-3.2-3b`
- **Unsuitable:** None

### 4. `code_generation` (Autocomplete, Patch Synthesis, SQL/Script Gen)
- **Frontier:** `gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-carbon`, `deepseek-v4-pro` (~95–97% SWE-bench Verified tier)
- **Strong:** `gpt-6.2-sol`, `claude-sonnet-5.5`, `gemini-4-hydrogen`, `mistral-large-4`, `deepseek-flash`, `llama-3.3-70b-turbo`, `gpt-4o`
- **Economy:** `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash-offpeak`, `llama-4-maverick`
- **Unsuitable:** `ministral-3-3b`, `llama-3.2-3b`

### 5. `rag_qa` (Grounded Retrieval Q&A)
- **Frontier:** `gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-carbon`, `gemini-4-hydrogen`, `deepseek-v4-pro`
- **Strong:** `gpt-6.2-sol`, `claude-sonnet-5.5`, `mistral-large-4`, `deepseek-flash`, `llama-3.3-70b-turbo`, `llama-4-maverick`, `gpt-4o`
- **Economy:** `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `deepseek-flash-offpeak`
- **Unsuitable:** `ministral-3-3b`, `llama-3.2-3b` (Higher hallucination risk on conflicting retrieved chunks)

### 6. `agentic_multistep` (Tool Calling, Planning Loops, Verification)
- **Frontier:** `gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-carbon`, `deepseek-v4-pro`
- **Strong:** `gpt-6.2-sol`, `claude-sonnet-5.5`, `gemini-4-hydrogen`, `mistral-large-4`
- **Economy:** `deepseek-flash`, `llama-3.3-70b-turbo`, `llama-4-maverick`, `gpt-4o`
- **Unsuitable:** `gpt-6-luna`, `claude-haiku-5.5`, `gemini-3.1-flash-lite`, `mistral-small-4`, `ministral-3-3b`, `deepseek-flash-offpeak`, `llama-3.2-3b`

---

## Where Engineering Judgment Was Applied
1. **Protecting Coding & Agentic Workloads from False Economy:** Even when a user selects `"cheapest that works"`, 3B models (`Ministral 3 3B`, `Llama 3.2 3B`) and nano/flash-lite models for multi-step tool-calling agents are explicitly marked `unsuitable`. Compounding tool-call errors across 5+ agent turns costs more in retries and user churn than token savings.
2. **Legacy `gpt-4o` Placement:** Because many real teams still describe *"GPT-4-class"* workloads (including the assignment's own prompt example), `gpt-4o` is retained as a legacy baseline at `strong` (not `frontier` in late 2026). That ensures teams on `gpt-4o` see realistic upgrades/downgrades to `gemini-4-hydrogen`, `gpt-6.2-sol`, or `mistral-large-4`.
3. **DeepSeek Off-Peak Modeling:** DeepSeek retired separate `deepseek-chat`/`deepseek-reasoner` endpoints in favor of `deepseek-v4-pro` and `deepseek-flash` with a 50% off-peak time window (outside 01–04 & 06–10 UTC). Modeling `deepseek-flash-offpeak` as its smallest tier with `batchDiscount = 0` prevents double-counting the same 50% discount twice.
4. **Classification Saturation:** For `classification_extraction`, mid-tier models (`GPT-6.2 Sol`, `Claude Sonnet 5.5`, `Gemini 4 Hydrogen`, `DeepSeek Flash`) perform at frontier parity on bounded schemas, so they are placed in `frontier` for classification specifically.
