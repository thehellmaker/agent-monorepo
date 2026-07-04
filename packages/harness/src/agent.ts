import type { LanguageModel } from "ai";
import type { ZodType } from "zod";
import { completeStructured, type Usage } from "./model.js";
import { renderEvidence, type EvidenceBundle } from "./evidence.js";

export interface Agent<Out> {
  role: string;
  model: LanguageModel;
  system: string;
  outputSchema: ZodType<Out>;
}

export interface AgentRun<Out> {
  output: Out;
  usage: Usage;
}

export async function runAgent<Out>(agent: Agent<Out>, task: string, evidence: EvidenceBundle): Promise<AgentRun<Out>> {
  const prompt = [
    task,
    "",
    "## Evidence",
    renderEvidence(evidence),
    "",
    "Ground every claim in the evidence above. Reference the evidence id (e.g. [price:close]) for each numeric claim. Do not invent figures — if the evidence is insufficient, say so.",
  ].join("\n");
  const { object, usage } = await completeStructured(agent.model, agent.system, prompt, agent.outputSchema);
  return { output: object, usage };
}
