export interface RunContext {
  log: (message: string) => void;
}

export interface Phase<In, Out> {
  name: string;
  run(input: In, context: RunContext): Promise<Out>;
}

export async function runPipeline<In, Out>(
  phases: Phase<any, any>[],
  input: In,
  context: RunContext = { log: () => {} },
): Promise<Out> {
  let value: unknown = input;
  for (const phase of phases) {
    context.log(`▶ ${phase.name}`);
    value = await phase.run(value, context);
  }
  return value as Out;
}
