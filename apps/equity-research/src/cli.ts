import { runMoA } from "./moa/runMoA.js";
import { EQUITY_PRESET } from "./presets.js";

const argv = process.argv.slice(2);
const equityMode = argv[0] === "--equity";
const question = (equityMode ? argv.slice(1) : argv).join(" ").trim();

if (!question) {
  console.error('usage: npm run agent -- [--equity] "<question>"');
  process.exit(1);
}

const result = await runMoA(question, {
  system: equityMode ? EQUITY_PRESET : undefined,
  onEvent: (event) => {
    switch (event.type) {
      case "panel_start":
        console.error(`panel: ${event.models.join(", ")}`);
        break;
      case "candidate":
        console.error(`  · answered: ${event.modelLabel}`);
        break;
      case "review":
        console.error(`  · reviewed: ${event.reviewerLabel}`);
        break;
      case "synthesize_start":
        console.error(`synthesizing with ${event.synthesizer}`);
        break;
      case "done":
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
