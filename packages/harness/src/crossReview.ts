import type { ZodType } from "zod";
import { addUsage, complete, completeStructured, emptyUsage, type Usage } from "./model.js";
import type { PanelModel } from "./panel.js";
import {
  DEFAULT_PROPOSER_SYSTEM,
  REVIEWER_SYSTEM,
  SYNTHESIZER_SYSTEM,
  buildReviewPrompt,
  buildSynthesisPrompt,
} from "./prompts.js";

export interface Candidate {
  label: string;
  modelLabel: string;
  modelId: string;
  text: string;
}

export interface Review {
  reviewerLabel: string;
  reviewerModelId: string;
  critique: string;
}

export type CrossReviewEvent =
  | { type: "propose"; modelLabel: string }
  | { type: "review"; reviewerLabel: string }
  | { type: "synthesize"; synthesizer: string }
  | { type: "error"; modelLabel: string; message: string };

export interface CrossReviewOptions<F> {
  proposerSystem?: string;
  reviewerSystem?: string;
  synthesizerSystem?: string;
  synthesizerModelId?: string;
  synthesisSchema?: ZodType<F>;
  maxOutputTokens?: number;
  onEvent?: (event: CrossReviewEvent) => void;
}

export interface CrossReviewResult<F> {
  final: F;
  candidates: Candidate[];
  reviews: Review[];
  synthesizer: string;
  usage: Usage;
}

interface Proposal {
  panelModel: PanelModel;
  text: string;
}

export async function crossReview<F = string>(
  panel: PanelModel[],
  task: string,
  options: CrossReviewOptions<F> = {},
): Promise<CrossReviewResult<F>> {
  if (panel.length === 0) {
    throw new Error("crossReview: panel is empty — resolve at least one model first.");
  }

  const onEvent = options.onEvent ?? (() => {});
  const usage = emptyUsage();
  const proposerSystem = options.proposerSystem ?? DEFAULT_PROPOSER_SYSTEM;
  const reviewerSystem = options.reviewerSystem ?? REVIEWER_SYSTEM;
  const synthesizerSystem = options.synthesizerSystem ?? SYNTHESIZER_SYSTEM;
  const maxOutputTokens = options.maxOutputTokens ?? 2048;

  const proposed = await Promise.all(
    panel.map(async (panelModel): Promise<Proposal | null> => {
      try {
        const { text, usage: turnUsage } = await complete(panelModel.model, proposerSystem, task, maxOutputTokens);
        addUsage(usage, turnUsage);
        onEvent({ type: "propose", modelLabel: panelModel.label });
        return { panelModel, text };
      } catch (error) {
        onEvent({ type: "error", modelLabel: panelModel.label, message: errorMessage(error) });
        return null;
      }
    }),
  );

  const survivors = proposed.filter((proposal): proposal is Proposal => proposal !== null);
  if (survivors.length === 0) {
    throw new Error("crossReview: every proposer failed — check the OpenRouter key and model slugs.");
  }

  const candidates: Candidate[] = survivors.map((survivor, index) => ({
    label: anonLabel(index),
    modelLabel: survivor.panelModel.label,
    modelId: survivor.panelModel.modelId,
    text: survivor.text,
  }));

  const reviewed = await Promise.all(
    survivors.map(async (survivor, index): Promise<Review | null> => {
      const others = candidates.filter((_, otherIndex) => otherIndex !== index);
      if (others.length === 0) {
        return null;
      }
      try {
        const { text, usage: turnUsage } = await complete(
          survivor.panelModel.model,
          reviewerSystem,
          buildReviewPrompt(task, others),
          maxOutputTokens,
        );
        addUsage(usage, turnUsage);
        onEvent({ type: "review", reviewerLabel: survivor.panelModel.label });
        return {
          reviewerLabel: survivor.panelModel.label,
          reviewerModelId: survivor.panelModel.modelId,
          critique: text,
        };
      } catch (error) {
        onEvent({ type: "error", modelLabel: survivor.panelModel.label, message: errorMessage(error) });
        return null;
      }
    }),
  );

  const reviews = reviewed.filter((review): review is Review => review !== null);

  const synthesizer = pickSynthesizer(
    survivors.map((survivor) => survivor.panelModel),
    options.synthesizerModelId,
  );
  onEvent({ type: "synthesize", synthesizer: synthesizer.label });
  const synthesisPrompt = buildSynthesisPrompt(task, candidates, reviews);

  let final: F;
  if (options.synthesisSchema) {
    const { object, usage: turnUsage } = await completeStructured(
      synthesizer.model,
      synthesizerSystem,
      synthesisPrompt,
      options.synthesisSchema,
      maxOutputTokens,
    );
    addUsage(usage, turnUsage);
    final = object;
  } else {
    const { text, usage: turnUsage } = await complete(synthesizer.model, synthesizerSystem, synthesisPrompt, maxOutputTokens);
    addUsage(usage, turnUsage);
    final = text as unknown as F;
  }

  return { final, candidates, reviews, synthesizer: synthesizer.label, usage };
}

function pickSynthesizer(panel: PanelModel[], synthesizerModelId?: string): PanelModel {
  if (synthesizerModelId) {
    const match = panel.find((model) => model.modelId === synthesizerModelId);
    if (match) {
      return match;
    }
  }
  return panel.find((model) => model.label === "claude") ?? panel[0]!;
}

function anonLabel(index: number): string {
  return `Answer ${String.fromCharCode(65 + index)}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
