import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { LanguageModel } from "ai";

export interface PanelModel {
  label: string;
  modelId: string;
  model: LanguageModel;
}

interface PanelEntry {
  label: string;
  slug: string;
}

const DEFAULT_PANEL: PanelEntry[] = [
  { label: "claude", slug: "anthropic/claude-opus-4.1" },
  { label: "gpt", slug: "openai/gpt-5" },
  { label: "gemini", slug: "google/gemini-2.5-pro" },
];

export function resolvePanel(): PanelModel[] {
  const apiKey = process.env["OPENROUTER_API_KEY"];
  if (!apiKey) {
    return [];
  }
  const openrouter = createOpenRouter({ apiKey });
  const entries = parseModels(process.env["OPENROUTER_MODELS"]) ?? DEFAULT_PANEL;
  return entries.map((entry) => ({
    label: entry.label,
    modelId: entry.slug,
    model: openrouter(entry.slug),
  }));
}

function parseModels(value: string | undefined): PanelEntry[] | undefined {
  if (!value) {
    return undefined;
  }
  const slugs = value
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean);
  if (slugs.length === 0) {
    return undefined;
  }
  return slugs.map((slug) => ({ label: labelFromSlug(slug), slug }));
}

function labelFromSlug(slug: string): string {
  const name = slug.split("/").pop() ?? slug;
  return name.split(":")[0] ?? name;
}
