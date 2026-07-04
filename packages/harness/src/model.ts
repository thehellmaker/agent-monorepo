import { generateText, generateObject } from "ai";
import type { LanguageModel } from "ai";
import type { ZodType } from "zod";

export interface Usage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface TextResult {
  text: string;
  usage: Usage;
}

export interface ObjectResult<T> {
  object: T;
  usage: Usage;
}

export function emptyUsage(): Usage {
  return { inputTokens: 0, outputTokens: 0, totalTokens: 0 };
}

export function addUsage(accumulator: Usage, turn: Usage): void {
  accumulator.inputTokens += turn.inputTokens;
  accumulator.outputTokens += turn.outputTokens;
  accumulator.totalTokens += turn.totalTokens;
}

export async function complete(
  model: LanguageModel,
  system: string,
  prompt: string,
  maxOutputTokens?: number,
): Promise<TextResult> {
  const result = await generateText({ model, system, prompt, maxOutputTokens });
  return { text: result.text, usage: normalizeUsage(result.usage) };
}

export async function completeStructured<T>(
  model: LanguageModel,
  system: string,
  prompt: string,
  schema: ZodType<T>,
  maxOutputTokens?: number,
): Promise<ObjectResult<T>> {
  const result = await generateObject({ model, system, prompt, schema, maxOutputTokens });
  return { object: result.object, usage: normalizeUsage(result.usage) };
}

function normalizeUsage(usage: { inputTokens?: number; outputTokens?: number; totalTokens?: number }): Usage {
  const inputTokens = usage.inputTokens ?? 0;
  const outputTokens = usage.outputTokens ?? 0;
  return { inputTokens, outputTokens, totalTokens: usage.totalTokens ?? inputTokens + outputTokens };
}
