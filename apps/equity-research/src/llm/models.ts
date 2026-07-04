import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import { google } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

type Provider = "anthropic" | "openai" | "google";

export interface PanelModel {
  label: string;
  provider: Provider;
  modelId: string;
  model: LanguageModel;
}

interface PanelEntry {
  label: string;
  provider: Provider;
  modelId: string;
  envKey: string;
}

const PANEL: PanelEntry[] = [
  { label: "claude", provider: "anthropic", modelId: "claude-opus-4-8", envKey: "ANTHROPIC_API_KEY" },
  { label: "gpt", provider: "openai", modelId: "gpt-5", envKey: "OPENAI_API_KEY" },
  { label: "gemini", provider: "google", modelId: "gemini-2.5-pro", envKey: "GOOGLE_GENERATIVE_AI_API_KEY" },
];

function createModel(provider: Provider, modelId: string): LanguageModel {
  switch (provider) {
    case "anthropic":
      return anthropic(modelId);
    case "openai":
      return openai(modelId);
    case "google":
      return google(modelId);
  }
}

export function resolvePanel(): PanelModel[] {
  return PANEL.filter((entry) => Boolean(process.env[entry.envKey])).map((entry) => ({
    label: entry.label,
    provider: entry.provider,
    modelId: entry.modelId,
    model: createModel(entry.provider, entry.modelId),
  }));
}
