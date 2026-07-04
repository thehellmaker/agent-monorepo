import { complete, type Usage } from "../llm/generate.js";
import { resolvePanel, type PanelModel } from "../llm/models.js";
import {
  DEFAULT_PROPOSER_SYSTEM,
  REVIEWER_SYSTEM,
  SYNTHESIZER_SYSTEM,
  buildReviewPrompt,
  buildSynthesisPrompt,
} from "./prompts.js";
import type { Candidate, MoAOptions, MoAResult, Review } from "./types.js";

export async function runMoA(question: string, options: MoAOptions = {}): Promise<MoAResult> {
  const panel = resolvePanel();
  if (panel.length === 0) {
    throw new Error(
      "No panel models available — set at least one provider API key (ANTHROPIC_API_KEY, OPENAI_API_KEY, or GOOGLE_GENERATIVE_AI_API_KEY).",
    );
  }

  const onEvent = options.onEvent ?? (() => {});
  const usage: Usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
  const proposerSystem = options.system ?? DEFAULT_PROPOSER_SYSTEM;

  onEvent({ type: "panel_start", models: panel.map((model) => model.label) });

  const candidates = await Promise.all(
    panel.map(async (panelModel, index): Promise<Candidate> => {
      const { text, usage: turnUsage } = await complete(panelModel.model, proposerSystem, question);
      addUsage(usage, turnUsage);
      onEvent({ type: "candidate", modelLabel: panelModel.label });
      return { label: anonLabel(index), modelLabel: panelModel.label, modelId: panelModel.modelId, text };
    }),
  );

  const reviews = await Promise.all(
    panel.map(async (panelModel, index): Promise<Review> => {
      const others = candidates.filter((_, otherIndex) => otherIndex !== index);
      const prompt = buildReviewPrompt(question, others);
      const { text, usage: turnUsage } = await complete(panelModel.model, REVIEWER_SYSTEM, prompt);
      addUsage(usage, turnUsage);
      onEvent({ type: "review", reviewerLabel: panelModel.label });
      return { reviewerLabel: panelModel.label, reviewerModelId: panelModel.modelId, critique: text };
    }),
  );

  const synthesizer = pickSynthesizer(panel, options.synthesizerModelId);
  onEvent({ type: "synthesize_start", synthesizer: synthesizer.label });
  const synthesisPrompt = buildSynthesisPrompt(question, candidates, reviews);
  const { text: final, usage: synthesisUsage } = await complete(synthesizer.model, SYNTHESIZER_SYSTEM, synthesisPrompt);
  addUsage(usage, synthesisUsage);

  onEvent({ type: "done" });

  return { question, candidates, reviews, final, synthesizer: synthesizer.label, usage };
}

function pickSynthesizer(panel: PanelModel[], synthesizerModelId?: string): PanelModel {
  if (synthesizerModelId) {
    const match = panel.find((model) => model.modelId === synthesizerModelId);
    if (match) {
      return match;
    }
  }
  return panel.find((model) => model.provider === "anthropic") ?? panel[0]!;
}

function anonLabel(index: number): string {
  return `Answer ${String.fromCharCode(65 + index)}`;
}

function addUsage(accumulator: Usage, turn: Usage): void {
  accumulator.inputTokens += turn.inputTokens;
  accumulator.outputTokens += turn.outputTokens;
  accumulator.totalTokens += turn.totalTokens;
}
