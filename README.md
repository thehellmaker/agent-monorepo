# agent-monorepo

A monorepo of AI agents. Each agent lives under `apps/*` and is built on a shared
**Mixture-of-Agents cross-review** mechanism: ask several LLMs the same question,
have each critique the others' answers (anonymously), then synthesize one
best-supported answer. The provider layer is the [Vercel AI SDK](https://github.com/vercel/ai),
so any model (Claude, GPT, Gemini, …) plugs in behind one interface.

```
question ─┬─> claude   ─> Answer A ─┐
          ├─> gpt      ─> Answer B ─┤  each model critiques the OTHERS
          └─> gemini   ─> Answer C ─┘  (anonymized: "Answer A/B/C")
                                    │
                    synthesizer (weighs evidence, not consensus) ─> FINAL
```

## Apps

| App | What it does |
|---|---|
| [`apps/equity-research`](apps/equity-research) | First agent — equity investment research via the cross-review panel. |

## Status

Design is grounded in the multi-LLM literature (Mixture-of-Agents, multi-agent
debate, LLM-as-jury, and the known failure modes — sycophancy, consensus-over-correctness,
identity bias). **Currently in the paper-research phase** — the cross-review engine
and app structure will firm up as the reading settles.

See:
- `docs/reading-list.md` — general MoA / multi-LLM papers
- `docs/equity-research-literature-survey.md` — equity/finance-specific agent literature (FinRobot, AlphaAgents, etc.) + architectural patterns and gaps relative to current implementation.

## Setup

```bash
pnpm install
cp .env.example .env   # add at least one provider key
```

The panel auto-includes only the providers whose key is set, so one key is enough
to start; diversity (multiple providers) is where the quality comes from.

## License

MIT
