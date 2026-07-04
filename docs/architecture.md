# Equity-Research Agent — Harness & Architecture

**Status**: Design proposal, July 2026. Synthesizes the general multi-LLM literature
(`docs/reading-list.md`) and the equity-specific survey (`docs/equity-research-literature-survey.md`)
into a concrete architecture for `apps/equity-research` and a reusable harness under `packages/harness`.

---

## 1. The core insight

The two bodies of research point in **different directions**, and the whole design hinges on
reconciling them rather than picking one:

- **General multi-LLM work** (Mixture-of-Agents, multi-agent debate, PoLL) says: use **symmetric,
  anonymized, provider-diverse peers** that critique each other — diversity and anonymity kill
  self-preference and identity bias.
- **Equity-research systems** (FinRobot, AlphaAgents, TradingAgents) say: use **heterogeneous
  role agents in a phased workflow, grounded in real tools/data**, because the hard part is
  numerical grounding and structured analysis, not consensus.

**Decision:** these are *different axes*, not competing choices.

- **Role specialization + phasing + tools** is the backbone (FinRobot's Data → Concept → Thesis).
- **Anonymized MoA cross-review** is a *primitive applied at one place* — the subjective **thesis/rating**
  stage, where judgment (not arithmetic) dominates and provider diversity actually helps.

We do **not** run symmetric cross-review over deterministic steps (fetching a price, computing a
ratio) — that's waste and a hallucination surface. Numbers come from tools; judgment goes through MoA.

---

## 2. Papers → design decisions

| Source | Contribution taken | Where it lands in the architecture |
|---|---|---|
| **FinRobot** (2411.08804) | Three-layer CoT: Data → Concept → Thesis | The phased pipeline backbone (§4) |
| **AlphaAgents** (2508.11152) | Role agents; explicit **risk-profile** personas; committee debate | Role agents in the Analysis phase; optional risk persona on the rating |
| **TradingAgents** (2412.20138) | Analyst roles + **bull/bear** debate; **structured comms** between agents ("avoid telephone effect") | Bull/Bear agents feed the thesis; all inter-phase handoffs are typed objects, NL only inside debate |
| **Mixture-of-Agents** (2406.04692) | Propose → share → synthesize with diverse models | The Thesis phase's cross-review primitive |
| **Multi-Agent Debate** (2305.14325) | Peer critique improves factuality | Cross-review step at Thesis |
| **PoLL** (2404.18796) | Diverse small models beat one big judge, less self-bias | Multi-provider panel; anonymized synthesizer |
| **Anonymization** (2510.07517) | Identity biases debate | Peers see "Answer A/B/C", never model names |
| **Voting vs Consensus** (2502.19130) | Voting/evidence beats forced consensus | Synthesizer weighs evidence + surfaces dissent, never averages |
| **FinanceBench / FinQA** (81% failure w/ retrieval) | Grounded financial QA is *hard* | Grounding-first; a numeric **verifier** pass; component eval |

---

## 3. Design principles

1. **Grounding first.** Every number is tool-derived and provenance-tagged. LLMs interpret evidence;
   they never invent figures. A final **verifier** rejects any numeric claim not traceable to evidence.
2. **Structured comms.** Phases exchange typed objects (Zod), not prose. NL is reserved for the
   debate/critique step. (TradingAgents' anti–"telephone effect".)
3. **MoA where judgment lives, tools where facts live.** Cross-review only at Thesis/rating.
4. **Provider diversity is a feature.** The Thesis panel uses Claude + GPT + Gemini (key-gated).
5. **Auditability.** The full trace (evidence, per-role analysis, candidates, critiques, synthesis)
   is retained. A research call you can't audit is worthless.
6. **Point-in-time discipline.** Data is stamped `asOf`; no look-ahead. Critical if outputs are ever backtested.

---

## 4. Architecture — the phased pipeline

```
 ticker/company
      │
 ┌────▼─────────────────────────────────────────────────────────────┐
 │ P0  INTAKE      resolve identifiers, as-of date, risk persona      │
 ├───────────────────────────────────────────────────────────────────┤
 │ P1  DATA        deterministic TOOLS → typed EvidenceBundle         │
 │  (Data-CoT)     prices/returns/vol · statements+ratios · filing    │
 │                 sections (MD&A, risk factors) · transcripts · news │
 │                 ── no LLM math here; tools compute, tag provenance ─│
 ├───────────────────────────────────────────────────────────────────┤
 │ P2  ANALYSIS    role agents in parallel, grounded in EvidenceBundle │
 │  (Concept-CoT)  Fundamentals · Valuation(DCF/multiples via code)   │
 │                 · Sentiment/News · Risk · Bull · Bear              │
 │                 ── each returns structured sub-analysis + evidence ─│
 ├───────────────────────────────────────────────────────────────────┤
 │ P3  THESIS      ★ MoA CROSS-REVIEW ★                                │
 │  (Thesis-CoT)   N diverse models each draft thesis+rating from the │
 │                 role analyses → anonymized peer critique →         │
 │                 synthesizer merges (evidence over consensus,       │
 │                 surfaces bull/bear dissent), applies risk persona  │
 ├───────────────────────────────────────────────────────────────────┤
 │ P4  REPORT      structured EquityReport (Zod) + VERIFIER pass       │
 │  + VERIFY       (every number ↔ evidence; flag unsupported) +      │
 │                 disclaimers + full audit trace                     │
 └────▼──────────────────────────────────────────────────────────────┘
   EquityReport (+ trace)
```

Why this shape: P1/P2 are deterministic and cheap; the expensive multi-provider MoA runs **once**, at
P3, where subjective synthesis actually benefits. P4 is the guardrail that makes the output trustworthy.

---

## 5. Harness abstractions (reusable — `packages/harness`)

**Build vs. buy: the harness is 100% custom.** We do **not** adopt a third-party agent
framework (LangGraph, AutoGen, CrewAI). The reasons are the "custom stuff" a generic framework
can't express cleanly: typed **evidence/provenance** that tools mint and agents must cite, the
deliberate **placement of MoA cross-review** at exactly one phase, the numeric **verifier**
guardrail, and **structured (typed) phase-to-phase comms**. A general framework would force these
into its own abstractions and we'd spend more effort fighting it than writing the orchestrator.

The **only** external dependency is the **Vercel AI SDK**, used *solely* as the provider/model-call
abstraction (Claude/GPT/Gemini behind one interface). It is not an agent harness, and it is wrapped
behind our own `complete()` / `completeStructured()` — so it is a swappable seam, not a framework we
build on top of. Everything below (evidence, tools, agent, crossReview, pipeline, verifier) is ours.

The harness is domain-agnostic; `apps/equity-research` supplies the phases, roles, tools, and schemas.

```ts
// ── model layer (over Vercel AI SDK) ────────────────────────────────
type ModelRef = LanguageModel;                     // any provider
complete(model, system, prompt): Promise<{ text; usage }>;
completeStructured<T>(model, system, prompt, schema: ZodType<T>): Promise<{ object: T; usage }>;

// ── grounding: deterministic, provenance-tagged ─────────────────────
interface Evidence {
  id: string;
  kind: "price" | "statement" | "ratio" | "filing" | "transcript" | "news";
  value: unknown;                 // number, table, or text span
  source: string;                 // "FMP:income_statement:2024" | "EDGAR:10-K:Item1A"
  asOf: string;                   // ISO date — point-in-time
}
interface EvidenceBundle { ticker: string; asOf: string; items: Evidence[]; }

interface Tool<I, O> {
  name: string;
  inputSchema: ZodType<I>;
  run(input: I): Promise<{ output: O; evidence: Evidence[] }>;   // tools MINT evidence
}

// ── agent primitive: one grounded reasoning step ────────────────────
interface Agent<Out> {
  role: string;
  model: ModelRef;
  system: string;
  tools?: Tool<any, any>[];
  run(input: unknown, evidence: EvidenceBundle):
    Promise<{ output: Out; usedEvidence: string[] }>;   // must cite evidence ids
}

// ── MoA cross-review primitive (generalizes today's runMoA) ─────────
interface CrossReview<Out> {
  proposers: ModelRef[];          // provider-diverse
  synthesizer: ModelRef;
  run(task: string, context: unknown):
    Promise<{ final: Out; candidates: Candidate[]; reviews: Review[] }>;
  // anonymized peers, self-excluded review, evidence-over-consensus synth
}

// ── workflow: typed phases ──────────────────────────────────────────
interface Phase<In, Out> { name: string; run(input: In, ctx: RunContext): Promise<Out>; }
interface Pipeline<In, Out> { phases: Phase<any, any>[]; run(input: In): Promise<{ output: Out; trace: Trace }>; }

// ── verifier: the guardrail ─────────────────────────────────────────
verifyNumericClaims(report: EquityReport, evidence: EvidenceBundle): Finding[];  // unsupported → flag
```

Key invariants:
- **Tools mint `Evidence`; agents consume it and cite ids.** An agent output with a number that
  references no evidence id is a defect the verifier catches.
- **`CrossReview` is the *only* place multiple providers run** — cost is concentrated and intentional.

---

## 6. Output schema (structured, Zod)

```ts
EquityReport = {
  ticker; companyName; asOf;
  rating: "strong_buy"|"buy"|"hold"|"sell"|"strong_sell";
  conviction: "low"|"medium"|"high";
  riskPersona: "risk_neutral"|"risk_averse";
  thesis: string;
  drivers: string[]; risks: string[];
  valuation: { method: "dcf"|"multiples"|"blend"; fairValue; priceTargets: {bear;base;bull}; assumptions: string[] };
  bullCase: string; bearCase: string; dissent: string;   // unresolved disagreement, stated not hidden
  citations: { claim: string; evidenceId: string }[];
  disclaimers: string;
}
```

---

## 7. Data & tools (P1)

| Need | Start (free/cheap) | Later |
|---|---|---|
| Prices, returns, volatility | `yfinance` | Polygon / EODHD |
| Statements, ratios, estimates | Financial Modeling Prep / Finnhub | FMP paid tiers |
| Filings (10-K/10-Q sections) | SEC EDGAR full-text + section parse | RAG index (risk factors, MD&A) |
| Transcripts, news | Finnhub / news API | dedicated transcript feed |
| Math (DCF, ratios, CAGR) | **code-execution tool** (deterministic) | — |

Rule: financial math runs in the code tool, not the model. FinanceBench's 81% failure rate is the
argument — retrieval alone isn't enough; compute must be deterministic.

---

## 8. Evaluation architecture

There is **no gold-standard "research report" dataset**, so evaluate component-wise + judge the memo:

- **Data/numeric layer** → FinanceBench, FinQA/ConvFinQA (does grounded QA return correct numbers?).
- **Retrieval faithfulness** → every citation resolves to a real evidence span.
- **Verifier coverage** → % of report numbers traceable to evidence (target: 100%).
- **Final memo** → LLM-judge rubric (FinRobot's Accuracy / Logicality / Storytelling) + spot human review.
- **Bias checks** → run risk-persona variants; measure disagreement surfaced (not suppressed).
- **Guard**: point-in-time data only; no look-ahead if backtesting recommendations.

---

## 9. Proposed repo layout

```
packages/
  harness/           @agents/harness — model, tools, evidence, agent, crossReview, pipeline, verify
apps/
  equity-research/   @agents/equity-research
    src/
      phases/        intake · data · analysis · thesis · report
      roles/         fundamentals · valuation · sentiment · risk · bull · bear (system prompts)
      tools/         prices · fundamentals · filings · calc (code-exec) · news
      schema.ts      EquityReport, EvidenceBundle
      pipeline.ts    wires P0–P4
      cli.ts
```

This also executes the earlier TODO: **extract the current MoA engine into `packages/harness`** so
future agents reuse it; `equity-research` becomes the first consumer.

---

## 10. Cost, latency, risk

- **Cost is concentrated at P3** (N providers × propose+review+synth). P1/P2 are cheap/deterministic.
  Gate P3 behind a flag; allow a "fast" mode that skips cross-review for a single-model thesis.
- **Latency**: P1 tools parallelize; P2 roles parallelize; P3 is the long pole.
- **Biggest risks**: (a) numeric hallucination → verifier + tool-computed math; (b) stale/wrong data →
  provenance + `asOf`; (c) sycophancy in cross-review → anonymization + evidence-over-consensus synth;
  (d) over-engineering → build incrementally (§11).

---

## 11. Incremental build plan

1. **Extract `packages/harness`** from today's `llm/` + `moa/` (model, crossReview, types). Wire the workspace.
2. **Evidence + Tool layer**: `getPrices`, `getFundamentals` (yfinance/FMP), a `calc` code-exec tool. Typed `EvidenceBundle`.
3. **P1 Data phase** end-to-end on one ticker (NVDA) → inspect the EvidenceBundle.
4. **P2 role agents** (start: Fundamentals, Valuation, Risk) grounded in evidence, structured output.
5. **P3 Thesis** = existing `crossReview` over the role analyses (this is where today's MoA slots in).
6. **P4 Report + Verifier** with the Zod schema.
7. **Eval harness**: FinanceBench/FinQA on the data layer; rubric judge on the memo.
8. Then: bull/bear, sentiment/news, filings RAG, risk personas, HTTP wrapper.

Ship 1–3 first; that alone (grounded data + one honest thesis) beats the current prompt-only agent.
```
