import type { Question } from "@/types";
import { validateQuestionSet } from "./validation";

// ── Curated bank ─────────────────────────────────────────────
import businessLaw from "../../data/questions/business-law.json";
import contract from "../../data/questions/contract.json";
import criminalLaw from "../../data/questions/criminal-law.json";
import flk1Other from "../../data/questions/flk1-other.json";
import flk2Other from "../../data/questions/flk2-other.json";
import landLaw from "../../data/questions/land-law.json";
import solicitorsAccounts from "../../data/questions/solicitors-accounts.json";
import tort from "../../data/questions/tort.json";

// ── Questions saved from the app ("Enregistrer dans data/questions") ──
// One file per subject, written by /api/questions/save (GitHub commit or local disk).
import impBusinessLaw from "../../data/questions/imported/business-law.json";
import impConstitutional from "../../data/questions/imported/constitutional-admin.json";
import impContract from "../../data/questions/imported/contract.json";
import impCriminal from "../../data/questions/imported/criminal-law.json";
import impDispute from "../../data/questions/imported/dispute-resolution.json";
import impEthics from "../../data/questions/imported/ethics.json";
import impLandLaw from "../../data/questions/imported/land-law.json";
import impLegalSystem from "../../data/questions/imported/legal-system.json";
import impProperty from "../../data/questions/imported/property-practice.json";
import impAccounts from "../../data/questions/imported/solicitors-accounts.json";
import impTort from "../../data/questions/imported/tort.json";
import impTrusts from "../../data/questions/imported/trusts.json";
import impWills from "../../data/questions/imported/wills-estates.json";

const CURATED_FILES: unknown[] = [contract, tort, businessLaw, landLaw, criminalLaw, solicitorsAccounts, flk1Other, flk2Other];

const IMPORTED_FILES: unknown[] = [
  impBusinessLaw, impConstitutional, impContract, impCriminal, impDispute, impEthics, impLandLaw,
  impLegalSystem, impProperty, impAccounts, impTort, impTrusts, impWills,
];

function load(files: unknown[], label: string): Question[] {
  const all = files.flatMap((f) => (Array.isArray(f) ? f : []));
  if (all.length === 0) return [];
  const { valid, errors } = validateQuestionSet(all, "seed");
  if (errors.length > 0 && process.env.NODE_ENV !== "production") {
    console.warn(`[MySQE] Invalid ${label} questions:`, errors);
  }
  return valid;
}

const CURATED = load(CURATED_FILES, "curated");
const curatedIds = new Set(CURATED.map((q) => q.id));

/** Ids of the hand-curated bank: reserved, they cannot be overwritten by imports. */
export const CURATED_IDS: ReadonlySet<string> = curatedIds;

/** The built-in bank: curated questions plus those saved to the repository from the app. */
export const SEED_QUESTIONS: readonly Question[] = [
  ...CURATED,
  ...load(IMPORTED_FILES, "imported").filter((q) => !curatedIds.has(q.id)),
];
