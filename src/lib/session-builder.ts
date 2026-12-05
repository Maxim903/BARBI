import type { Question, SubjectId, UserProgress } from "@/types";
import { isInErrorLog } from "./srs";
import { shuffle } from "./utils";

export type QuestionFilter = "all" | "unseen" | "incorrect" | "favourites" | "difficult";

export interface BuildOptions {
  bank: readonly Question[];
  progress: UserProgress;
  subjects: SubjectId[];
  count: number;
  filter: QuestionFilter;
}

export function filterPool({ bank, progress, subjects, filter }: Omit<BuildOptions, "count">): Question[] {
  const subjectSet = new Set(subjects);
  const fav = new Set(progress.favourites);
  const diff = new Set(progress.difficult);
  return bank.filter((q) => {
    if (!subjectSet.has(q.subject)) return false;
    const stat = progress.questionStats[q.id];
    switch (filter) {
      case "unseen":
        return !stat || stat.attempts === 0;
      case "incorrect":
        return isInErrorLog(stat);
      case "favourites":
        return fav.has(q.id);
      case "difficult":
        return diff.has(q.id);
      default:
        return true;
    }
  });
}

/**
 * Pick `count` questions, prioritising those never seen, then those due for review,
 * while keeping a random order so sessions feel fresh.
 */
export function buildQuestionIds(opts: BuildOptions): string[] {
  const pool = filterPool(opts);
  const now = Date.now();
  const weighted = shuffle(pool).sort((a, b) => priority(opts.progress, a.id, now) - priority(opts.progress, b.id, now));
  return shuffle(weighted.slice(0, Math.max(1, opts.count))).map((q) => q.id);
}

function priority(progress: UserProgress, id: string, now: number): number {
  const s = progress.questionStats[id];
  if (!s) return 0; // unseen first
  if (!s.lastCorrect) return 1; // then failed
  if (s.dueAt <= now) return 2; // then due
  return 3 + s.box;
}

/** Error-log session: every question last answered wrongly or flagged as difficult. */
export function errorLogIds(bank: readonly Question[], progress: UserProgress): string[] {
  const diff = new Set(progress.difficult);
  return bank.filter((q) => isInErrorLog(progress.questionStats[q.id]) || diff.has(q.id)).map((q) => q.id);
}
