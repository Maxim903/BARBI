import type { FLKCategory, Subject, SubjectId } from "@/types";

export const SUBJECTS: readonly Subject[] = [
  // ── FLK1 ────────────────────────────────────────────────
  { id: "business-law", name: "Business Law and Practice", shortName: "Business Law", flk: "FLK1", description: "Company law, partnerships, insolvency, taxation of businesses and corporate finance." },
  { id: "dispute-resolution", name: "Dispute Resolution", shortName: "Dispute Resolution", flk: "FLK1", description: "Civil litigation procedure under the CPR, ADR, limitation, costs and enforcement." },
  { id: "contract", name: "Contract Law", shortName: "Contract", flk: "FLK1", description: "Formation, terms, vitiating factors, discharge and remedies." },
  { id: "tort", name: "Tort Law", shortName: "Tort", flk: "FLK1", description: "Negligence, occupiers' liability, nuisance, vicarious liability and defences." },
  { id: "legal-system", name: "The Legal System of England and Wales", shortName: "Legal System", flk: "FLK1", description: "Sources of law, courts, precedent and statutory interpretation." },
  { id: "constitutional-admin", name: "Constitutional and Administrative Law and EU Law", shortName: "Public Law", flk: "FLK1", description: "Parliamentary sovereignty, the executive, human rights, judicial review and retained EU law." },
  { id: "ethics", name: "Legal Services and Ethics & Professional Conduct", shortName: "Ethics", flk: "FLK1", description: "SRA Principles and Codes of Conduct, regulation of legal services. Examined pervasively across FLK1 and FLK2.", transversal: true },
  // ── FLK2 ────────────────────────────────────────────────
  { id: "property-practice", name: "Property Practice", shortName: "Property Practice", flk: "FLK2", description: "Residential and commercial conveyancing, leases, planning and SDLT." },
  { id: "wills-estates", name: "Wills and the Administration of Estates", shortName: "Wills & Estates", flk: "FLK2", description: "Validity of wills, intestacy, probate, administration and inheritance tax." },
  { id: "solicitors-accounts", name: "Solicitors Accounts", shortName: "Accounts", flk: "FLK2", description: "SRA Accounts Rules 2019, client and business money, double-entry bookkeeping." },
  { id: "land-law", name: "Land Law", shortName: "Land Law", flk: "FLK2", description: "Registered and unregistered land, co-ownership, leases, easements, covenants and mortgages." },
  { id: "trusts", name: "Trusts", shortName: "Trusts", flk: "FLK2", description: "Express, resulting and constructive trusts, trustees' duties and breach of trust." },
  { id: "criminal-law", name: "Criminal Law and Practice", shortName: "Criminal Law", flk: "FLK2", description: "Offences, defences, police station advice, bail, trial procedure, evidence and sentencing." },
] as const;

const SUBJECT_MAP = new Map<SubjectId, Subject>(SUBJECTS.map((s) => [s.id, s]));

export const SUBJECT_IDS: readonly SubjectId[] = SUBJECTS.map((s) => s.id);

export function getSubject(id: SubjectId): Subject {
  const s = SUBJECT_MAP.get(id);
  if (!s) throw new Error(`Unknown subject: ${id}`);
  return s;
}

export function isSubjectId(value: unknown): value is SubjectId {
  return typeof value === "string" && SUBJECT_MAP.has(value as SubjectId);
}

export function subjectsByFlk(flk: FLKCategory): Subject[] {
  return SUBJECTS.filter((s) => s.flk === flk);
}

/** Official SQE1 format: 2 papers × 90 questions × 153 minutes → 102 s per question. */
export const SECONDS_PER_QUESTION = 102;
export const DEFAULT_PASS_MARK = 57;
