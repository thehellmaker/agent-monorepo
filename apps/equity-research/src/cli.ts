import { resolvePanel, crossReview } from "@agents/harness";
import { EQUITY_PRESET } from "./presets.js";

for (const envPath of ["../../.env", ".env"]) {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // no .env at this path — try the next, then fall back to the shell environment
  }
}

const question = process.argv
  .slice(2)
  .filter((arg) => arg !== "--")
  .join(" ")
  .trim();

if (!question) {
  console.error('usage: pnpm --filter @agents/equity-research agent -- "<ticker or question>"');
  process.exit(1);
}

const panel = resolvePanel();
if (panel.length === 0) {
  console.error("No models available. Set OPENROUTER_API_KEY (get one at https://openrouter.ai/keys) in .env or your shell.");
  process.exit(1);
}

console.error(`panel: ${panel.map((model) => `${model.label}(${model.modelId})`).join(", ")}`);

const result = await crossReview(panel, question, {
  proposerSystem: EQUITY_PRESET,
  maxOutputTokens: 8000,
  onEvent: (event) => {
    switch (event.type) {
      case "propose":
        console.error(`  · answered: ${event.modelLabel}`);
        break;
      case "review":
        console.error(`  · reviewed: ${event.reviewerLabel}`);
        break;
      case "synthesize":
        console.error(`synthesizing with ${event.synthesizer}`);
        break;
      case "error":
        console.error(`  ! ${event.modelLabel} failed: ${event.message}`);
        break;
    }
  },
});

console.log("\n=== PANEL ANSWERS ===");
for (const candidate of result.candidates) {
  console.log(`\n[${candidate.label}] (${candidate.modelLabel})\n${candidate.text}`);
}

console.log("\n=== CROSS-REVIEW ===");
for (const review of result.reviews) {
  console.log(`\n[${review.reviewerLabel} reviews]\n${review.critique}`);
}

console.log(`\n=== SYNTHESIS (${result.synthesizer}) ===\n${result.final}`);
console.error(
  `\ntokens: ${result.usage.totalTokens} (in ${result.usage.inputTokens} / out ${result.usage.outputTokens})`,
);
