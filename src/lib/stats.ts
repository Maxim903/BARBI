import type { ExamSession, FLKCategory, Question, SubjectId, UserProgress } from "@/types";
import { SUBJECTS } from "./subjects";
import { dateKey, pct } from "./utils";

export interface SubjectStat {
  id: SubjectId;
  available: number;
  seen: number;
  attempts: number;
  correct: number;
  accuracy: number;
}

export interface Overview {
  totalAttempts: number;
  totalCorrect: number;
  accuracy: number;
  uniqueSeen: number;
  bankSize: number;
  avgTimeMs: number;
  streak: number;
  bestStreak: number;
  todayCount: number;
  bySubject: SubjectStat[];
  byFlk: Record<FLKCategory, { attempts: number; correct: number; accuracy: number; seen: number; available: number }>;
}

export function computeOverview(progress: UserProgress, bank: readonly Question[]): Overview {
  const subjectOf = new Map(bank.map((q) => [q.id, q.subject] as const));
  const bySubject = new Map<SubjectId, SubjectStat>(
    SUBJECTS.map((s) => [s.id, { id: s.id, available: 0, seen: 0, attempts: 0, correct: 0, accuracy: 0 }]),
  );
  for (const q of bank) {
    const s = bySubject.get(q.subject);
    if (s) s.available += 1;
  }

  let totalAttempts = 0;
  let totalCorrect = 0;
  let totalTime = 0;
  let uniqueSeen = 0;
  for (const [qid, stat] of Object.entries(progress.questionStats)) {
    const subject = subjectOf.get(qid);
    if (!subject) continue; // question deleted from bank
    totalAttempts += stat.attempts;
    totalCorrect += stat.correct;
    totalTime += stat.totalTimeMs;
    uniqueSeen += 1;
    const s = bySubject.get(subject);
    if (s) {
      s.seen += 1;
      s.attempts += stat.attempts;
      s.correct += stat.correct;
    }
  }
  for (const s of bySubject.values()) s.accuracy = pct(s.correct, s.attempts);

  const byFlk = {
    FLK1: { attempts: 0, correct: 0, accuracy: 0, seen: 0, available: 0 },
    FLK2: { attempts: 0, correct: 0, accuracy: 0, seen: 0, available: 0 },
  };
  for (const subj of SUBJECTS) {
    const s = bySubject.get(subj.id);
    if (!s) continue;
    const f = byFlk[subj.flk];
    f.attempts += s.attempts;
    f.correct += s.correct;
    f.seen += s.seen;
    f.available += s.available;
  }
  byFlk.FLK1.accuracy = pct(byFlk.FLK1.correct, byFlk.FLK1.attempts);
  byFlk.FLK2.accuracy = pct(byFlk.FLK2.correct, byFlk.FLK2.attempts);

  const { current, best } = computeStreak(progress.activity);

  return {
    totalAttempts,
    totalCorrect,
    accuracy: pct(totalCorrect, totalAttempts),
    uniqueSeen,
    bankSize: bank.length,
    avgTimeMs: totalAttempts ? totalTime / totalAttempts : 0,
    streak: current,
    bestStreak: best,
    todayCount: progress.activity[dateKey()] ?? 0,
    bySubject: [...bySubject.values()],
    byFlk,
  };
}

/** Consecutive days with activity, ending today (or yesterday if nothing yet today). */
export function computeStreak(activity: Record<string, number>): { current: number; best: number } {
  const days = Object.keys(activity)
    .filter((k) => (activity[k] ?? 0) > 0)
    .sort();
  if (days.length === 0) return { current: 0, best: 0 };

  let best = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(`${days[i - 1]}T00:00:00`);
    const cur = new Date(`${days[i]}T00:00:00`);
    const diff = Math.round((cur.getTime() - prev.getTime()) / 86_400_000);
    run = diff === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }

  const set = new Set(days);
  const cursor = new Date();
  if (!set.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let current = 0;
  while (set.has(dateKey(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { current, best };
}

/** Last `n` days of activity, oldest first. */
export function recentActivity(activity: Record<string, number>, n = 28): { key: string; count: number }[] {
  const out: { key: string; count: number }[] = [];
  const d = new Date();
  d.setDate(d.getDate() - (n - 1));
  for (let i = 0; i < n; i++) {
    const key = dateKey(d);
    out.push({ key, count: activity[key] ?? 0 });
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export interface SessionReport {
  total: number;
  answered: number;
  correct: number;
  score: number;
  flagged: number;
  totalTimeMs: number;
  bySubject: { id: SubjectId; total: number; correct: number; score: number }[];
}

export function sessionReport(session: ExamSession, bankMap: Map<string, Question>): SessionReport {
  const per = new Map<SubjectId, { total: number; correct: number }>();
  let answered = 0;
  let correct = 0;
  let flagged = 0;
  let totalTimeMs = 0;
  for (const qid of session.questionIds) {
    const q = bankMap.get(qid);
    const a = session.answers[qid];
    if (a?.selected) answered += 1;
    if (a?.correct) correct += 1;
    if (a?.flagged) flagged += 1;
    totalTimeMs += a?.timeMs ?? 0;
    if (q) {
      const s = per.get(q.subject) ?? { total: 0, correct: 0 };
      s.total += 1;
      if (a?.correct) s.correct += 1;
      per.set(q.subject, s);
    }
  }
  return {
    total: session.questionIds.length,
    answered,
    correct,
    score: pct(correct, session.questionIds.length),
    flagged,
    totalTimeMs,
    bySubject: [...per.entries()]
      .map(([id, v]) => ({ id, ...v, score: pct(v.correct, v.total) }))
      .sort((a, b) => a.score - b.score),
  };
}
