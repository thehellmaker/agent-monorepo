import type { Usage } from "../llm/generate.js";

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

export interface MoAResult {
  question: string;
  candidates: Candidate[];
  reviews: Review[];
  final: string;
  synthesizer: string;
  usage: Usage;
}

export type MoAEvent =
  | { type: "panel_start"; models: string[] }
  | { type: "candidate"; modelLabel: string }
  | { type: "review"; reviewerLabel: string }
  | { type: "synthesize_start"; synthesizer: string }
  | { type: "done" };

export interface MoAOptions {
  system?: string;
  synthesizerModelId?: string;
  onEvent?: (event: MoAEvent) => void;
}
