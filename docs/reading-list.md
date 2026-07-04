# Reading list — multi-LLM cross-review

Curated for the pattern this repo builds: *same question → multiple LLMs → cross-critique
(anonymized) → synthesize*. Ordered so each paper builds on the last. Check them off as you go.

**Minimum viable path:** 1 → 2 → 6 → 8, then 3 and 10.

## Start here — the architecture
- [ ] **Mixture-of-Agents Enhances LLM Capabilities** — Wang et al. 2024 · https://arxiv.org/abs/2406.04692
      Proposers answer → aggregator refines using all answers. This is the core flow.
- [ ] **Improving Factuality and Reasoning through Multiagent Debate** — Du et al. 2023 · https://arxiv.org/abs/2305.14325
      Why models critiquing each other beats a single pass.

## Ensembling & fusion
- [ ] **LLM-Blender: Pairwise Ranking + Generative Fusion** — Jiang et al. 2023 · https://arxiv.org/abs/2306.02561
      Rank candidates, then fuse the best — alternative to a single synthesizer.
- [ ] **More Agents Is All You Need** — Li et al. 2024 · https://arxiv.org/abs/2402.05120
      Sampling + majority vote; the cheap baseline the design must beat.

## The synthesizer / judge step
- [ ] **Judging LLM-as-a-Judge (MT-Bench)** — Zheng et al. 2023 · https://arxiv.org/abs/2306.05685
      How well LLMs judge, and their biases (position, verbosity, self-preference).
- [ ] **Replacing Judges with Juries (PoLL)** — Verga et al. 2024 · https://arxiv.org/abs/2404.18796
      A panel of diverse models beats one big judge — cheaper, less self-bias.
- [ ] **ChatEval: Multi-Agent Debate for Evaluation** — Chan et al. 2023 · https://arxiv.org/abs/2308.07201
      Debate applied to judging specifically.

## Failure modes — design defenses against these
- [ ] **Talk Isn't Always Cheap: Failure Modes in Multi-Agent Debate** — 2025 · https://arxiv.org/abs/2509.05396
      Where debate makes things worse.
- [ ] **When Identity Skews Debate: Anonymization for Bias-Reduced Reasoning** — 2025 · https://arxiv.org/abs/2510.07517
      Why peer answers are anonymized ("Answer A/B/C").
- [ ] **Voting or Consensus? Decision-Making in Multi-Agent Debate** — 2025 · https://arxiv.org/abs/2502.19130
      Voting often beats forcing consensus.

## Building blocks / cheap baselines (skim)
- [ ] **Self-Consistency** — Wang et al. 2022 · https://arxiv.org/abs/2203.11171
- [ ] **Self-Refine** — Madaan et al. 2023 · https://arxiv.org/abs/2303.17651
- [ ] **LM vs LM: Detecting Factual Errors via Cross-Examination** — Cohen et al. 2023 · https://arxiv.org/abs/2305.13281

> Links verified directly for the architecture, jury, and failure-mode papers; the building-block
> IDs are standard but search the title on arXiv if a link 404s.

## Domain-specific (Equity Research / Financial Agents)

See the dedicated survey: `equity-research-literature-survey.md`

Key highlights to read alongside the general list:
- FinRobot (multi-layer CoT for equity: Data → Concept → Thesis)
- AlphaAgents (role agents + debate + risk profiles for stock selection)
- TradingAgents (analyst roles + bull/bear + risk mgmt; hybrid structured comms)
- Practical repos: FinRobot equity module, ai-investment-agent (LangGraph)
