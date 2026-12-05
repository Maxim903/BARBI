import type { Question } from "@/types";
import { SUBJECTS } from "./subjects";

export const EXAMPLE_QUESTION: Question = {
  id: "my-contract-001",
  subject: "contract",
  topic: "Acceptance – silence",
  difficulty: "medium",
  scenario:
    "A seller writes to a buyer offering to sell a vintage car for £15,000 and adds: 'If I hear nothing from you by Friday, I shall consider the car yours.' The buyer decides to buy the car but does not reply. On Saturday the seller sells the car to a third party.",
  question: "Which of the following best describes whether a contract was concluded between the seller and the buyer?",
  options: [
    { key: "A", text: "Yes, because the seller stipulated that silence would amount to acceptance.", explanation: "Incorrect. An offeror cannot impose a contract by stipulating that silence is acceptance (Felthouse v Bindley)." },
    { key: "B", text: "No, because acceptance must generally be communicated and silence does not amount to acceptance.", explanation: "Correct. Felthouse v Bindley: silence cannot constitute acceptance, even where the offeree has mentally decided to accept." },
    { key: "C", text: "Yes, because the buyer had decided to buy the car before Friday.", explanation: "Incorrect. An uncommunicated mental decision is not acceptance." },
    { key: "D", text: "No, because the offer was revoked when the car was sold to the third party.", explanation: "Incorrect. Revocation must be communicated; in any event no contract had been formed." },
    { key: "E", text: "Yes, because the postal rule applies to the seller's letter.", explanation: "Incorrect. The postal rule applies to letters of acceptance, not to offers." },
  ],
  correct: "B",
  explanation: "Acceptance must be communicated to the offeror; silence is not acceptance (Felthouse v Bindley (1862)).",
  references: ["Felthouse v Bindley (1862) 11 CB NS 869"],
};

export const IMPORT_TEMPLATE = {
  $schema: "/schema/question.schema.json",
  _instructions:
    "Fill the `questions` array. Each question needs a unique `id`, a `subject` from the allowed list, exactly 5 options keyed A–E (each with text and explanation), the `correct` key and a general `explanation`. `topic`, `difficulty` (easy|medium|hard) and `references` are optional.",
  _allowedSubjects: SUBJECTS.map((s) => `${s.id} (${s.flk} – ${s.name})`),
  questions: [EXAMPLE_QUESTION],
};

export function llmPrompt(subjectName = "<SUBJECT>", subjectId = "<subject-id>", count = 20): string {
  return `You are an expert examiner for the SRA Solicitors Qualifying Examination (SQE1) in England and Wales.

Write ${count} original Single Best Answer (SBA) multiple-choice questions on "${subjectName}", in the official SQE1 style:
- A realistic, detailed factual scenario in British legal English (80–160 words).
- A precise call of the question testing the APPLICATION of the law to the facts ("Which of the following best describes…").
- Exactly 5 plausible options (A–E) with only ONE best answer. Distractors must reflect common errors.
- For EVERY option, a 1–3 sentence explanation of why it is right or wrong, citing statutes, rules and leading cases.
- A short overall teaching point and a list of references.
- Accurate as at the current SQE1 assessment specification. Vary the position of the correct answer.

Return ONLY valid JSON (no markdown fences) matching exactly this structure:
{
  "questions": [
    {
      "id": "${subjectId}-llm-001",
      "subject": "${subjectId}",
      "topic": "string",
      "difficulty": "easy | medium | hard",
      "scenario": "string",
      "question": "string",
      "options": [
        { "key": "A", "text": "string", "explanation": "string" },
        { "key": "B", "text": "string", "explanation": "string" },
        { "key": "C", "text": "string", "explanation": "string" },
        { "key": "D", "text": "string", "explanation": "string" },
        { "key": "E", "text": "string", "explanation": "string" }
      ],
      "correct": "A | B | C | D | E",
      "explanation": "string",
      "references": ["string"]
    }
  ]
}

Allowed values for "subject": ${SUBJECTS.map((s) => s.id).join(", ")}.`;
}
