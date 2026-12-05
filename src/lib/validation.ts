import { OPTION_KEYS, type Difficulty, type OptionKey, type Question, type QuestionOption } from "@/types";
import { isSubjectId } from "./subjects";

export interface ValidationResult {
  valid: Question[];
  errors: { index: number; id?: string; messages: string[] }[];
}

const DIFFICULTIES: readonly Difficulty[] = ["easy", "medium", "hard"];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function nonEmpty(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function isOptionKey(v: unknown): v is OptionKey {
  return typeof v === "string" && (OPTION_KEYS as readonly string[]).includes(v);
}

/**
 * Validate a single raw object against the Question schema.
 * Returns the normalised question or a list of human-readable errors.
 */
export function validateQuestion(
  raw: unknown,
  source: Question["source"] = "user",
): { ok: true; question: Question } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!isRecord(raw)) return { ok: false, errors: ["L'élément n'est pas un objet JSON."] };

  const id = nonEmpty(raw.id) ? raw.id.trim() : "";
  if (!id) errors.push("`id` manquant ou vide.");
  if (!isSubjectId(raw.subject)) errors.push(`\`subject\` invalide : ${JSON.stringify(raw.subject)}.`);
  if (!nonEmpty(raw.scenario)) errors.push("`scenario` manquant.");
  if (!nonEmpty(raw.question)) errors.push("`question` manquante.");
  if (!isOptionKey(raw.correct)) errors.push("`correct` doit être l'une des lettres A, B, C, D ou E.");
  if (!nonEmpty(raw.explanation)) errors.push("`explanation` manquante.");

  const difficulty: Difficulty =
    typeof raw.difficulty === "string" && (DIFFICULTIES as readonly string[]).includes(raw.difficulty)
      ? (raw.difficulty as Difficulty)
      : "medium";

  const options: QuestionOption[] = [];
  if (!Array.isArray(raw.options) || raw.options.length !== 5) {
    errors.push("`options` doit être un tableau de exactement 5 options (A–E).");
  } else {
    raw.options.forEach((opt, i) => {
      const expectedKey = OPTION_KEYS[i];
      if (!isRecord(opt)) {
        errors.push(`Option #${i + 1} invalide.`);
        return;
      }
      if (opt.key !== expectedKey) errors.push(`Option #${i + 1} : \`key\` doit être "${expectedKey}".`);
      if (!nonEmpty(opt.text)) errors.push(`Option ${expectedKey} : \`text\` manquant.`);
      options.push({
        key: expectedKey as OptionKey,
        text: nonEmpty(opt.text) ? opt.text.trim() : "",
        explanation: nonEmpty(opt.explanation) ? opt.explanation.trim() : "",
      });
    });
  }

  let references: string[] | undefined;
  if (raw.references !== undefined) {
    if (Array.isArray(raw.references) && raw.references.every((r) => typeof r === "string")) {
      references = raw.references.map((r: string) => r.trim()).filter(Boolean);
    } else {
      errors.push("`references` doit être un tableau de chaînes.");
    }
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    question: {
      id,
      subject: raw.subject as Question["subject"],
      topic: nonEmpty(raw.topic) ? raw.topic.trim() : undefined,
      difficulty,
      scenario: (raw.scenario as string).trim(),
      question: (raw.question as string).trim(),
      options,
      correct: raw.correct as OptionKey,
      explanation: (raw.explanation as string).trim(),
      references,
      source,
    },
  };
}

/** Validate a whole import payload: either an array of questions or `{ questions: [...] }`. */
export function validateQuestionSet(payload: unknown, source: Question["source"] = "user"): ValidationResult {
  const list: unknown[] = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.questions)
      ? payload.questions
      : [];
  const result: ValidationResult = { valid: [], errors: [] };
  if (list.length === 0) {
    result.errors.push({ index: -1, messages: ["Aucune question trouvée : attendu un tableau ou { \"questions\": [...] }."] });
    return result;
  }
  const seen = new Set<string>();
  list.forEach((raw, index) => {
    const r = validateQuestion(raw, source);
    if (r.ok) {
      if (seen.has(r.question.id)) {
        result.errors.push({ index, id: r.question.id, messages: ["`id` dupliqué dans le fichier."] });
        return;
      }
      seen.add(r.question.id);
      result.valid.push(r.question);
    } else {
      result.errors.push({ index, id: isRecord(raw) && typeof raw.id === "string" ? raw.id : undefined, messages: r.errors });
    }
  });
  return result;
}
