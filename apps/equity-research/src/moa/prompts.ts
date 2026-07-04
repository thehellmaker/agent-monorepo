import type { Candidate, Review } from "./types.js";

export const DEFAULT_PROPOSER_SYSTEM =
  "You are an expert analyst. Answer the question directly and rigorously. State your reasoning and key assumptions. If you are uncertain, say so rather than guessing.";

export const REVIEWER_SYSTEM =
  "You are a critical peer reviewer. You are shown anonymized answers to a question produced by other systems. Evaluate each answer independently on correctness, evidence, and reasoning. Point out factual errors, unsupported claims, and gaps. Do NOT defer to agreement between answers — if several answers share the same mistake, say so explicitly. Never soften a critique to match a perceived consensus. Be specific.";

export const SYNTHESIZER_SYSTEM =
  "You are a synthesizer. Given a question, several candidate answers, and peer critiques of those answers, produce the single best-supported final answer. Weigh correctness and evidence, not popularity or agreement. Incorporate valid corrections from the critiques and discard claims the critiques refute. If material disagreement remains unresolved, state it explicitly rather than papering over it.";

export function buildReviewPrompt(question: string, others: Candidate[]): string {
  const blocks = others.map((candidate) => `[${candidate.label}]\n${candidate.text}`).join("\n\n");
  return `Question:\n${question}\n\nAnonymized answers from other systems:\n\n${blocks}\n\nCritique each answer above independently.`;
}

export function buildSynthesisPrompt(question: string, candidates: Candidate[], reviews: Review[]): string {
  const answers = candidates.map((candidate) => `[${candidate.label}]\n${candidate.text}`).join("\n\n");
  const critiques = reviews.map((review, index) => `[Critique ${index + 1}]\n${review.critique}`).join("\n\n");
  return `Question:\n${question}\n\nCandidate answers:\n\n${answers}\n\nPeer critiques:\n\n${critiques}\n\nProduce the final, best-supported answer.`;
}
