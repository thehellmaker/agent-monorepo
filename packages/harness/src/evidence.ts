export type EvidenceKind = "price" | "statement" | "ratio" | "filing" | "transcript" | "news" | "computed";

export interface Evidence {
  id: string;
  kind: EvidenceKind;
  value: unknown;
  source: string;
  asOf: string;
}

export interface EvidenceBundle {
  subject: string;
  asOf: string;
  items: Evidence[];
}

export function createBundle(subject: string, asOf: string): EvidenceBundle {
  return { subject, asOf, items: [] };
}

export function evidenceId(kind: EvidenceKind, key: string): string {
  return `${kind}:${key}`;
}

export function addEvidence(bundle: EvidenceBundle, evidence: Evidence): void {
  bundle.items.push(evidence);
}

export function findEvidence(bundle: EvidenceBundle, id: string): Evidence | undefined {
  return bundle.items.find((item) => item.id === id);
}

export function renderEvidence(bundle: EvidenceBundle): string {
  if (bundle.items.length === 0) {
    return "(no evidence provided)";
  }
  return bundle.items
    .map((item) => `- [${item.id}] (${item.kind} · ${item.source} · asOf ${item.asOf}): ${formatValue(item.value)}`)
    .join("\n");
}

function formatValue(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}
