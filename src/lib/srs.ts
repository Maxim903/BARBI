import type { QuestionStat } from "@/types";

/**
 * Leitner-style spaced repetition.
 * A wrong answer sends the card back to box 0 (due immediately);
 * a correct answer promotes it one box, with growing intervals.
 */
const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
const DAY_MS = 86_400_000;

export function updateStat(prev: QuestionStat | undefined, correct: boolean, timeMs: number, now = Date.now()): QuestionStat {
  const base: QuestionStat = prev ?? { attempts: 0, correct: 0, lastSeen: 0, lastCorrect: false, box: 0, dueAt: 0, totalTimeMs: 0 };
  const box = correct ? Math.min(base.box + 1, INTERVAL_DAYS.length - 1) : 0;
  const interval = INTERVAL_DAYS[box] ?? 0;
  return {
    attempts: base.attempts + 1,
    correct: base.correct + (correct ? 1 : 0),
    lastSeen: now,
    lastCorrect: correct,
    box,
    dueAt: now + interval * DAY_MS,
    totalTimeMs: base.totalTimeMs + Math.max(0, timeMs),
  };
}

/** A question belongs in the error log if last answered wrongly, or is in a low box and due. */
export function isInErrorLog(stat: QuestionStat | undefined, now = Date.now()): boolean {
  if (!stat || stat.attempts === 0) return false;
  if (!stat.lastCorrect) return true;
  return stat.box <= 2 && stat.correct < stat.attempts && stat.dueAt <= now;
}

export const BOX_LABELS = ["Nouveau / raté", "1 jour", "3 jours", "1 semaine", "2 semaines", "Maîtrisé"] as const;
