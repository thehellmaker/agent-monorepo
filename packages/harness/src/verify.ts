import { findEvidence, type EvidenceBundle } from "./evidence.js";

export interface NumericClaim {
  claim: string;
  evidenceId?: string;
}

export interface Finding {
  claim: string;
  reason: string;
}

export function verifyNumericClaims(claims: NumericClaim[], evidence: EvidenceBundle): Finding[] {
  const findings: Finding[] = [];
  for (const claim of claims) {
    if (!claim.evidenceId) {
      findings.push({ claim: claim.claim, reason: "no evidence cited" });
    } else if (!findEvidence(evidence, claim.evidenceId)) {
      findings.push({ claim: claim.claim, reason: `evidence '${claim.evidenceId}' not found` });
    }
  }
  return findings;
}
