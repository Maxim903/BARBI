/**
 * Core domain types for MySQE Prep.
 * The SQE1 syllabus is split into two Functioning Legal Knowledge assessments (FLK1 / FLK2).
 */

export type FLKCategory = "FLK1" | "FLK2";

export type SubjectId =
  // FLK1
  | "business-law"
  | "dispute-resolution"
  | "contract"
  | "tort"
  | "legal-system"
  | "constitutional-admin"
  | "ethics"
  // FLK2
  | "property-practice"
  | "wills-estates"
  | "solicitors-accounts"
  | "land-law"
  | "trusts"
  | "criminal-law";

export interface Subject {
  id: SubjectId;
  name: string;
  shortName: string;
  flk: FLKCategory;
  description: string;
  /** Transversal subjects (e.g. Ethics) are examined pervasively across both papers. */
  transversal?: boolean;
}

export type OptionKey = "A" | "B" | "C" | "D" | "E";

export const OPTION_KEYS: readonly OptionKey[] = ["A", "B", "C", "D", "E"] as const;

export type Difficulty = "easy" | "medium" | "hard";

export interface QuestionOption {
  key: OptionKey;
  text: string;
  /** Why this option is right (for the correct key) or wrong (for distractors). */
  explanation: string;
}

export interface Question {
  id: string;
  subject: SubjectId;
  /** Optional finer-grained syllabus topic, e.g. "Misrepresentation". */
  topic?: string;
  difficulty: Difficulty;
  /** Factual scenario in British legal English. */
  scenario: string;
  /** The call of the question (single best answer). */
  question: string;
  options: QuestionOption[];
  correct: OptionKey;
  /** Overall teaching point. */
  explanation: string;
  /** Statutes, cases, rules referenced. */
  references?: string[];
  /** "seed" for the built-in bank, "user" for manually added / imported. */
  source?: "seed" | "user";
}

export type SessionMode = "practice" | "mock" | "review";

export interface AnswerRecord {
  questionId: string;
  selected: OptionKey | null;
  correct: boolean;
  /** Time spent on the question, in milliseconds. */
  timeMs: number;
  flagged: boolean;
}

export interface ExamSession {
  id: string;
  mode: SessionMode;
  title: string;
  questionIds: string[];
  createdAt: number;
  /** Total allowed time in seconds (mock mode only). */
  timeLimitSec?: number;
  /** Answers keyed by question id. */
  answers: Record<string, AnswerRecord>;
  currentIndex: number;
  /** Seconds elapsed (persisted so a mock can be resumed). */
  elapsedSec: number;
  completedAt?: number;
}

export interface QuestionStat {
  attempts: number;
  correct: number;
  lastSeen: number;
  lastCorrect: boolean;
  /** Leitner box for spaced repetition (0 = new/failed … 5 = mastered). */
  box: number;
  /** Timestamp after which the question is due again. */
  dueAt: number;
  totalTimeMs: number;
}

export interface StudyPlan {
  /** ISO date (yyyy-mm-dd) of the exam. */
  examDate?: string;
  /** Target score in percent. */
  targetScore: number;
  /** Daily question goal. */
  dailyGoal: number;
}

export interface UserProgress {
  version: 1;
  questionStats: Record<string, QuestionStat>;
  /** Question ids marked by the user as difficult / favourites. */
  favourites: string[];
  difficult: string[];
  sessions: ExamSession[];
  /** Map of yyyy-mm-dd → number of questions answered that day. */
  activity: Record<string, number>;
  plan: StudyPlan;
  customQuestions: Question[];
}
