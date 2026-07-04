import type { ZodType } from "zod";
import type { Evidence } from "./evidence.js";

export interface ToolResult<O> {
  output: O;
  evidence: Evidence[];
}

export interface Tool<I, O> {
  name: string;
  description: string;
  inputSchema: ZodType<I>;
  run(input: I): Promise<ToolResult<O>>;
}

export function defineTool<I, O>(tool: Tool<I, O>): Tool<I, O> {
  return tool;
}
