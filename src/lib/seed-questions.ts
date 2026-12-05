import type { Question } from "@/types";
import { validateQuestionSet } from "./validation";

import businessLaw from "../../data/questions/business-law.json";
import contract from "../../data/questions/contract.json";
import criminalLaw from "../../data/questions/criminal-law.json";
import flk1Other from "../../data/questions/flk1-other.json";
import flk2Other from "../../data/questions/flk2-other.json";
import landLaw from "../../data/questions/land-law.json";
import solicitorsAccounts from "../../data/questions/solicitors-accounts.json";
import tort from "../../data/questions/tort.json";

/**
 * The built-in question bank. To add a new seed file, drop it in /data/questions
 * and add an import above — every file is validated at module load.
 */
const RAW_FILES: unknown[] = [contract, tort, businessLaw, landLaw, criminalLaw, solicitorsAccounts, flk1Other, flk2Other];

function loadSeed(): Question[] {
  const all = RAW_FILES.flatMap((f) => (Array.isArray(f) ? f : []));
  const { valid, errors } = validateQuestionSet(all, "seed");
  if (errors.length > 0 && process.env.NODE_ENV !== "production") {
    console.warn("[MySQE] Invalid seed questions:", errors);
  }
  return valid;
}

export const SEED_QUESTIONS: readonly Question[] = loadSeed();
