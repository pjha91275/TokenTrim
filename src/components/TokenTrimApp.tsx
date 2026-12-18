"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Copy,
  Cpu,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { calculateAuditSummary } from "@/lib/cost-engine";
import {
  MODEL_BY_ID,
  PROVIDER_META,
  TASK_TYPE_LABELS,
  getModelsByProvider,
} from "@/lib/models";
import {
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type ProviderId,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/types";
import {
  DEFAULT_WORKLOADS,
  HIGH_SAVINGS_PRESET,
  LEAN_STACK_PRESET,
  SAMPLE_PLAIN_ENGLISH_PROMPTS,
} from "./Presets";
import { ResultsDashboard } from "./ResultsDashboard";

const STORAGE_KEY = "tokentrim:audit-state:v1";

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};

interface PersistedState {
  plainText: string;
  workloads: WorkloadLine[];
  hasCalculated: boolean;
  aiEnabled: boolean;
}

const DEFAULT_STATE: PersistedState = {
  plainText: SAMPLE_PLAIN_ENGLISH_PROMPTS[0].text,
  workloads: DEFAULT_WORKLOADS,
  hasCalculated: false,
  aiEnabled: true,
};

const DEFAULT_SERIALIZED = JSON.stringify(DEFAULT_STATE);
const storeListeners = new Set<() => void>();

function subscribeAuditStore(listener: () => void) {
  storeListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    storeListeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getAuditStoreSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? DEFAULT_SERIALIZED;
  } catch {
    return DEFAULT_SERIALIZED;
  }
}

function getAuditStoreServerSnapshot(): string {
  return DEFAULT_SERIALIZED;
}

function saveAuditStore(next: PersistedState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  for (const listener of storeListeners) {
    listener();
  }
}

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 border border-amber-200">
      Inferred
    </span>
  );
}

export function TokenTrimApp() {
  const serializedState = useSyncExternalStore(
    subscribeAuditStore,
    getAuditStoreSnapshot,
    getAuditStoreServerSnapshot
  );

  const persisted = useMemo<PersistedState>(() => {
    try {
      const parsed = JSON.parse(serializedState) as Partial<PersistedState>;
      return {
        plainText:
          typeof parsed.plainText === "string"
            ? parsed.plainText
            : DEFAULT_STATE.plainText,
        workloads:
          Array.isArray(parsed.workloads) && parsed.workloads.length > 0
            ? parsed.workloads
            : DEFAULT_STATE.workloads,
        hasCalculated:
          typeof parsed.hasCalculated === "boolean"
            ? parsed.hasCalculated
            : false,
        aiEnabled:
          typeof parsed.aiEnabled === "boolean" ? parsed.aiEnabled : true,
      };
    } catch {
      return DEFAULT_STATE;
    }
  }, [serializedState]);

  const { plainText, workloads, hasCalculated, aiEnabled } = persisted;

  function patchState(
    updater: Partial<PersistedState> | ((prev: PersistedState) => PersistedState)
  ) {
    const next =
      typeof updater === "function"
        ? updater(persisted)
        : { ...persisted, ...updater };
    saveAuditStore(next);
  }

  const setPlainText = (val: string) => patchState({ plainText: val });
  const setWorkloads = (
    updater: WorkloadLine[] | ((prev: WorkloadLine[]) => WorkloadLine[])
  ) =>
    patchState((prev) => ({
      ...prev,
      workloads:
        typeof updater === "function" ? updater(prev.workloads) : updater,
    }));
  const setHasCalculated = (val: boolean) => patchState({ hasCalculated: val });
  const setAiEnabled = (updater: boolean | ((prev: boolean) => boolean)) =>
    patchState((prev) => ({
      ...prev,
      aiEnabled:
        typeof updater === "function" ? updater(prev.aiEnabled) : updater,
    }));

  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<{
    type: "info" | "warning" | "success";
    message: string;
  } | null>(null);
  const [needsReviewBanner, setNeedsReviewBanner] = useState(false);

  const manualSectionRef = useRef<HTMLElement | null>(null);
  const resultsSectionRef = useRef<HTMLDivElement | null>(null);

  const summary = useMemo(() => {
    if (!hasCalculated) return null;
    return calculateAuditSummary(workloads);
  }, [hasCalculated, workloads]);

  async function handleAiParse() {
    if (!aiEnabled) {
      setAiNotice({
        type: "info",
        message:
          "AI intake is turned off. Enter or edit your workload lines manually below.",
      });
      manualSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }

    if (plainText.trim().length < 10) {
      setAiNotice({
        type: "warning",
        message: "Please write at least 10 characters describing your workload.",
      });
      return;
    }

    setAiLoading(true);
    setAiNotice(null);

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plainText }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        setAiNotice({
          type: "warning",
          message:
            data.error ||
            "AI intake could not parse this description. Switched to manual workload entry.",
        });
        manualSectionRef.current?.scrollIntoView({ behavior: "smooth" });
        return;
      }

      if (Array.isArray(data.workloads) && data.workloads.length > 0) {
        patchState({
          workloads: data.workloads,
          // Must review/edit before calculating cost
          hasCalculated: false,
        });
        setNeedsReviewBanner(true);
        setAiNotice({
          type: "success",
          message:
            data.assumptionsNote ||
            "Extracted workload lines below. Review amber 'Inferred' badges before calculating.",
        });
        manualSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    } catch {
      setAiNotice({
        type: "warning",
        message:
          "Network timeout reaching AI intake. Switched to manual workload entry—your cost math works 100% deterministically.",
      });
      manualSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    } finally {
      setAiLoading(false);
    }
  }

  function updateWorkload<K extends keyof WorkloadLine>(
    id: string,
    field: K,
    value: WorkloadLine[K]
  ) {
    setWorkloads((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const nextInferred = (w.inferredFields ?? []).filter(
          (f) => f !== String(field)
        );
        return {
          ...w,
          [field]: value,
          inferredFields: nextInferred,
        };
      })
    );
  }

  function handleProviderChange(id: string, provider: ProviderId) {
    const models = getModelsByProvider(provider);
    const nextModel = models[0];
    setWorkloads((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const nextInferred = (w.inferredFields ?? []).filter(
          (f) => f !== "provider" && f !== "modelId"
        );
        return {
          ...w,
          provider,
          modelId: nextModel ? nextModel.id : w.modelId,
          inferredFields: nextInferred,
        };
      })
    );
  }

  function addWorkload() {
    if (workloads.length >= 15) return;
    const newId = `line-${Date.now().toString(36)}`;
    setWorkloads((prev) => [
      ...prev,
      {
        id: newId,
        name: `Workload ${prev.length + 1}`,
        provider: "openai",
        modelId: "gpt-6.2-sol",
        requestsPerMonth: 25_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 300,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 40,
        batchEligiblePct: 0,
      },
    ]);
  }

  function duplicateWorkload(line: WorkloadLine) {
    if (workloads.length >= 15) return;
    const newId = `line-${Date.now().toString(36)}`;
    setWorkloads((prev) => [
      ...prev,
      { ...line, id: newId, name: `${line.name} (Copy)` },
    ]);
  }

  function removeWorkload(id: string) {
    if (workloads.length <= 1) return;
    setWorkloads((prev) => prev.filter((w) => w.id !== id));
  }

  function loadPreset(preset: WorkloadLine[], autoCalc = true) {
    patchState({ workloads: preset, hasCalculated: autoCalc });
    setNeedsReviewBanner(false);
    setAiNotice(null);
    if (autoCalc) {
      setTimeout(() => {
        resultsSectionRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    }
  }

  function resetAll() {
    saveAuditStore(DEFAULT_STATE);
    setNeedsReviewBanner(false);
    setAiNotice(null);
  }

  function handleCalculate() {
    setNeedsReviewBanner(false);
    setHasCalculated(true);
    setTimeout(() => {
      resultsSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white font-mono text-sm font-bold">
              TT
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-slate-900">
                  TokenTrim
                </span>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 border border-indigo-200">
                  by Meterline
                </span>
              </div>
            </div>
          </div>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-3 sm:gap-5 text-sm"
          >
            <a
              href="#intake"
              className="hidden text-slate-600 hover:text-slate-900 sm:inline"
            >
              Audit Tool
            </a>
            <a
              href="#faq"
              className="hidden text-slate-600 hover:text-slate-900 sm:inline"
            >
              FAQ
            </a>
            <button
              type="button"
              onClick={() => setAiEnabled((v) => !v)}
              aria-pressed={aiEnabled}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
                aiEnabled
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-slate-300 bg-slate-100 text-slate-700"
              }`}
              title="Toggle Plain-English AI parsing on or off"
            >
              <Cpu className="h-3.5 w-3.5" />
              AI Intake: {aiEnabled ? "On" : "Off"}
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Deterministic cost math &bull; 6 providers &bull; No login
                required
              </div>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
                Stop overpaying for frontier models.
              </h1>
              <p className="mt-4 text-base text-slate-600 sm:text-lg leading-relaxed">
                Audit your LLM API stack in 60 seconds—see exact model
                downgrades, caching, batching, and routing savings backed by
                published pricing.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#intake"
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition"
                >
                  <Calculator className="h-4 w-4" />
                  Audit My LLM Stack
                </a>
                <button
                  type="button"
                  onClick={() => loadPreset(HIGH_SAVINGS_PRESET, true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50 transition cursor-pointer"
                >
                  Try $5k+/mo Coding &amp; RAG Demo
                </button>
                <button
                  type="button"
                  onClick={() => loadPreset(LEAN_STACK_PRESET, true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Try Lean Stack (&lt;$50/mo)
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Main Calculator Workspace */}
        <div
          id="intake"
          className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6"
        >
          {/* Step 1: Plain-English Intake */}
          <section
            aria-labelledby="plain-english-heading"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                    1
                  </span>
                  <h2
                    id="plain-english-heading"
                    className="text-lg font-semibold text-slate-900"
                  >
                    Describe your LLM workloads in plain English
                  </h2>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Skip guessing token counts upfront—our AI parser extracts
                  structured lines for you to review and edit before any math
                  runs.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Optional &bull; Manual form works with AI off
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {SAMPLE_PLAIN_ENGLISH_PROMPTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setPlainText(sample.text)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Load: {sample.label}
                </button>
              ))}
            </div>

            <div className="mt-3">
              <label htmlFor="plain-english-input" className="sr-only">
                Plain-English workload description
              </label>
              <textarea
                id="plain-english-input"
                rows={3}
                maxLength={2000}
                value={plainText}
                onChange={(e) => setPlainText(e.target.value)}
                placeholder="Example: We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500 tabular-nums">
                  {plainText.length} / 2,000 characters
                </span>
                <button
                  type="button"
                  onClick={handleAiParse}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
                >
                  <Wand2 className="h-4 w-4" />
                  {aiLoading
                    ? "Extracting Workloads..."
                    : aiEnabled
                    ? "Extract Fields with AI"
                    : "AI Off — Jump to Manual Form"}
                </button>
              </div>
            </div>

            {aiNotice && (
              <div
                role="status"
                className={`mt-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                  aiNotice.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : aiNotice.type === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-slate-200 bg-slate-50 text-slate-800"
                }`}
              >
                {aiNotice.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                )}
                <span>{aiNotice.message}</span>
              </div>
            )}
          </section>

          {/* Step 2: Review & Edit Workloads (Manual Form) */}
          <section
            ref={manualSectionRef}
            aria-labelledby="workload-editor-heading"
            className="space-y-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                  2
                </span>
                <h2
                  id="workload-editor-heading"
                  className="text-lg font-semibold text-slate-900"
                >
                  Review &amp; customize workload lines
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={addWorkload}
                  disabled={workloads.length >= 15}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Add workload
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            </div>

            {needsReviewBanner && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <strong>Review before calculating:</strong> Fields marked{" "}
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase border border-amber-200">
                  Inferred
                </span>{" "}
                were estimated from your description. Adjust any numbers below,
                then click <strong>Calculate Cost Breakdown</strong>.
              </div>
            )}

            <div className="space-y-4">
              {workloads.map((line, index) => {
                const providerModels = getModelsByProvider(line.provider);
                const selectedModel = MODEL_BY_ID[line.modelId];
                const inferred = new Set(line.inferredFields ?? []);

                return (
                  <div
                    key={line.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
                  >
                    {/* Line header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                      <div className="flex flex-1 items-center gap-2 min-w-[200px]">
                        <span className="font-mono text-xs font-semibold text-slate-400">
                          #{index + 1}
                        </span>
                        <label
                          htmlFor={`name-${line.id}`}
                          className="sr-only"
                        >
                          Workload name
                        </label>
                        <input
                          id={`name-${line.id}`}
                          type="text"
                          maxLength={120}
                          value={line.name}
                          onChange={(e) =>
                            updateWorkload(line.id, "name", e.target.value)
                          }
                          className="w-full max-w-sm rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        {selectedModel && (
                          <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                            ${selectedModel.inputPer1M} in / $
                            {selectedModel.outputPer1M} out per 1M
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => duplicateWorkload(line)}
                          title="Duplicate workload"
                          aria-label={`Duplicate ${line.name}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeWorkload(line.id)}
                          disabled={workloads.length <= 1}
                          title="Remove workload"
                          aria-label={`Remove ${line.name}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Grid inputs */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label
                          htmlFor={`provider-${line.id}`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Current Provider
                          <InferredBadge show={inferred.has("provider")} />
                        </label>
                        <select
                          id={`provider-${line.id}`}
                          value={line.provider}
                          onChange={(e) =>
                            handleProviderChange(
                              line.id,
                              e.target.value as ProviderId
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        >
                          {PROVIDER_IDS.map((pid) => (
                            <option key={pid} value={pid}>
                              {PROVIDER_META[pid].label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`model-${line.id}`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Current Model
                          <InferredBadge show={inferred.has("modelId")} />
                        </label>
                        <select
                          id={`model-${line.id}`}
                          value={line.modelId}
                          onChange={(e) =>
                            updateWorkload(line.id, "modelId", e.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        >
                          {providerModels.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.scaleTier})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`task-${line.id}`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Task Type
                          <InferredBadge show={inferred.has("taskType")} />
                        </label>
                        <select
                          id={`task-${line.id}`}
                          value={line.taskType}
                          onChange={(e) =>
                            updateWorkload(
                              line.id,
                              "taskType",
                              e.target.value as TaskType
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        >
                          {TASK_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {TASK_TYPE_LABELS[t]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`quality-${line.id}`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Quality Requirement
                          <InferredBadge
                            show={inferred.has("qualityRequirement")}
                          />
                        </label>
                        <select
                          id={`quality-${line.id}`}
                          value={line.qualityRequirement}
                          onChange={(e) =>
                            updateWorkload(
                              line.id,
                              "qualityRequirement",
                              e.target.value as QualityRequirement
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                        >
                          {QUALITY_REQUIREMENTS.map((q) => (
                            <option key={q} value={q}>
                              {QUALITY_LABELS[q]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`reqs-${line.id}`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Requests / month
                          <InferredBadge
                            show={inferred.has("requestsPerMonth")}
                          />
                        </label>
                        <input
                          id={`reqs-${line.id}`}
                          type="number"
                          min={1}
                          max={1_000_000_000}
                          value={line.requestsPerMonth}
                          onChange={(e) =>
                            updateWorkload(
                              line.id,
                              "requestsPerMonth",
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`in-tok-${line.id}`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Avg Input Tokens / req
                          <InferredBadge show={inferred.has("avgInputTokens")} />
                        </label>
                        <input
                          id={`in-tok-${line.id}`}
                          type="number"
                          min={1}
                          max={2_000_000}
                          value={line.avgInputTokens}
                          onChange={(e) =>
                            updateWorkload(
                              line.id,
                              "avgInputTokens",
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`out-tok-${line.id}`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Avg Output Tokens / req
                          <InferredBadge
                            show={inferred.has("avgOutputTokens")}
                          />
                        </label>
                        <input
                          id={`out-tok-${line.id}`}
                          type="number"
                          min={1}
                          max={500_000}
                          value={line.avgOutputTokens}
                          onChange={(e) =>
                            updateWorkload(
                              line.id,
                              "avgOutputTokens",
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor={`prefix-${line.id}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Repeated Prefix %
                            <InferredBadge
                              show={inferred.has("repeatedPrefixPct")}
                            />
                          </label>
                          <input
                            id={`prefix-${line.id}`}
                            type="number"
                            min={0}
                            max={100}
                            value={line.repeatedPrefixPct}
                            onChange={(e) =>
                              updateWorkload(
                                line.id,
                                "repeatedPrefixPct",
                                Math.min(
                                  100,
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`batch-${line.id}`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            24h Batch %
                            <InferredBadge
                              show={inferred.has("batchEligiblePct")}
                            />
                          </label>
                          <input
                            id={`batch-${line.id}`}
                            type="number"
                            min={0}
                            max={100}
                            value={line.batchEligiblePct}
                            onChange={(e) =>
                              updateWorkload(
                                line.id,
                                "batchEligiblePct",
                                Math.min(
                                  100,
                                  Math.max(0, Number(e.target.value) || 0)
                                )
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="text-sm text-slate-600">
                <strong className="text-slate-900">100% deterministic math:</strong>{" "}
                No AI touches your pricing calculations or model rankings.
              </div>
              <button
                type="button"
                onClick={handleCalculate}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                {hasCalculated
                  ? "Refresh Cost Breakdown"
                  : "Calculate Cost Breakdown"}
              </button>
            </div>
          </section>

          {/* Step 3: Results */}
          {summary && (
            <div
              id="results-section"
              ref={resultsSectionRef}
              className="pt-2 space-y-6"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  3
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  Your Deterministic Cost &amp; Savings Audit
                </h2>
              </div>
              <ResultsDashboard summary={summary} workloads={workloads} />
            </div>
          )}

          {/* Social Proof (explicitly labeled mocked) */}
          <section
            aria-labelledby="social-proof-heading"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="social-proof-heading"
                className="text-base font-semibold text-slate-900"
              >
                Example Stack Audits
              </h2>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                Sample / Mocked Pre-Launch Snapshots
              </span>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  B2B Support SaaS (Mocked)
                </p>
                <p className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">
                  -68% monthly LLM bill
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  &ldquo;Moved ticket tagging off frontier models and enabled
                  prefix caching on our 4k-token policy prompt.&rdquo;
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  DevTools Copilot (Mocked)
                </p>
                <p className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">
                  $41,400/yr saved
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  &ldquo;Routed autocomplete turns to mid-tier models and locked
                  in 20% committed capacity via Meterline.&rdquo;
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Fintech Ops Team (Mocked)
                </p>
                <p className="mt-1 text-lg font-bold text-emerald-700 tabular-nums">
                  50% async batch cut
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  &ldquo;Our nightly compliance summaries didn&apos;t need
                  real-time endpoints. One flag cut spend in half.&rdquo;
                </p>
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section
            id="faq"
            aria-labelledby="faq-heading"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2
              id="faq-heading"
              className="text-lg font-semibold text-slate-900"
            >
              Frequently Asked Questions
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              <div className="py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Is my data stored?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Form inputs stay in your browser&apos;s localStorage while you
                  experiment. We only store your workload numbers on our server if
                  you explicitly submit your email to generate a shareable link—and
                  your email and company name are strictly stripped from the
                  public report URL.
                </p>
              </div>
              <div className="py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  How accurate is this?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Every token rate, cache read/write multiplier, and 50% batch
                  discount is pulled directly from official provider pricing docs
                  (checked December 15, 2026) and documented in{" "}
                  <code className="font-mono text-xs">PRICING_SOURCES.md</code>.
                  We apply levers sequentially so savings are never
                  double-counted.
                </p>
              </div>
              <div className="py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Where is AI used in TokenTrim?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Only in Step 1 (Plain-English intake) to convert your text into
                  editable JSON fields. If AI is turned off, fails, or hits our
                  daily spend cap, the manual form and cost engine continue to
                  work 100% deterministically.
                </p>
              </div>
              <div className="py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  How does Meterline&apos;s 20% committed capacity discount work?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Meterline aggregates committed-use capacity across providers and
                  runs a difficulty-aware routing gateway, passing a flat 20%
                  discount off remaining list spend on top of self-serve
                  optimisations.
                </p>
              </div>
              <div className="py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Why didn&apos;t you recommend the cheapest 3B model for my coding
                  agent?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Model tiers are mapped per task type using Artificial Analysis,
                  LMArena, and SWE-bench Verified benchmarks. Edge 3B models are
                  marked unsuitable for complex code generation or multi-step
                  agents so recommendations never break production quality.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>
            TokenTrim &mdash; Built for Meterline &bull; Prices verified
            2026-12-15
          </span>
          <span>
            Zero client secrets &bull; Deterministic cost engine &bull; Privacy-first
            share links
          </span>
        </div>
      </footer>
    </div>
  );
}
