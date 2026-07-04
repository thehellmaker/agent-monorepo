import { generateText } from "ai";
import type { LanguageModel } from "ai";

export interface Usage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface Completion {
  text: string;
  usage: Usage;
}

export async function complete(model: LanguageModel, system: string, prompt: string): Promise<Completion> {
  const result = await generateText({ model, system, prompt });
  return { text: result.text, usage: normalizeUsage(result.usage) };
}

function normalizeUsage(usage: { inputTokens?: number; outputTokens?: number; totalTokens?: number }): Usage {
  const inputTokens = usage.inputTokens ?? 0;
  const outputTokens = usage.outputTokens ?? 0;
  return {
    inputTokens,
    outputTokens,
    totalTokens: usage.totalTokens ?? inputTokens + outputTokens,
  };
}
