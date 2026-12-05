"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ExamSession, Question, SessionMode, StudyPlan, UserProgress } from "@/types";
import { SEED_QUESTIONS } from "./seed-questions";
import { DEFAULT_PASS_MARK } from "./subjects";
import { updateStat } from "./srs";
import { dateKey, uid } from "./utils";
import { validateQuestionSet } from "./validation";

const STORAGE_KEY = "mysqe-prep:v1";
const MAX_SESSIONS = 100;

export function emptyProgress(): UserProgress {
  return {
    version: 1,
    questionStats: {},
    favourites: [],
    difficult: [],
    sessions: [],
    activity: {},
    plan: { targetScore: 65, dailyGoal: 30 },
    customQuestions: [],
  };
}

function toggleInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Defensive parse of a stored / imported progress object. */
export function parseProgress(raw: unknown): UserProgress | null {
  if (!isRecord(raw) || raw.version !== 1) return null;
  const base = emptyProgress();
  const custom = Array.isArray(raw.customQuestions) ? validateQuestionSet(raw.customQuestions, "user").valid : [];
  return {
    version: 1,
    questionStats: isRecord(raw.questionStats) ? (raw.questionStats as UserProgress["questionStats"]) : base.questionStats,
    favourites: Array.isArray(raw.favourites) ? raw.favourites.filter((x): x is string => typeof x === "string") : [],
    difficult: Array.isArray(raw.difficult) ? raw.difficult.filter((x): x is string => typeof x === "string") : [],
    sessions: Array.isArray(raw.sessions) ? (raw.sessions as ExamSession[]) : [],
    activity: isRecord(raw.activity) ? (raw.activity as UserProgress["activity"]) : {},
    plan: isRecord(raw.plan) ? { ...base.plan, ...(raw.plan as Partial<StudyPlan>) } : base.plan,
    customQuestions: custom,
  };
}

export interface ImportQuestionsResult {
  added: number;
  updated: number;
  skipped: string[];
}

interface ProgressContextValue {
  hydrated: boolean;
  progress: UserProgress;
  bank: Question[];
  bankMap: Map<string, Question>;
  passMark: number;
  createSession: (input: { mode: SessionMode; title: string; questionIds: string[]; timeLimitSec?: number }) => string;
  saveSession: (session: ExamSession) => void;
  deleteSession: (id: string) => void;
  /** Record a single answer in the question statistics (practice / review modes). */
  recordAnswer: (questionId: string, correct: boolean, timeMs: number) => void;
  /** Close a session; in mock mode, all answers are written to statistics at once. */
  finishSession: (session: ExamSession) => void;
  toggleFavourite: (questionId: string) => void;
  toggleDifficult: (questionId: string) => void;
  setPlan: (plan: Partial<StudyPlan>) => void;
  addQuestions: (questions: Question[]) => ImportQuestionsResult;
  deleteQuestion: (id: string) => void;
  importProgress: (raw: unknown) => boolean;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<UserProgress>(emptyProgress);
  const [hydrated, setHydrated] = useState(false);
  const skipNextSave = useRef(true);

  // Load once on mount (client only).
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = parseProgress(JSON.parse(stored));
        if (parsed) setProgress(parsed);
      }
    } catch (err) {
      console.error("[MySQE] Could not read saved progress", err);
    }
    setHydrated(true);
  }, []);

  // Autosave on every change after hydration.
  useEffect(() => {
    if (!hydrated) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (err) {
      console.error("[MySQE] Could not save progress", err);
    }
  }, [progress, hydrated]);

  const bank = useMemo(() => {
    const seedIds = new Set(SEED_QUESTIONS.map((q) => q.id));
    return [...SEED_QUESTIONS, ...progress.customQuestions.filter((q) => !seedIds.has(q.id))];
  }, [progress.customQuestions]);

  const bankMap = useMemo(() => new Map(bank.map((q) => [q.id, q] as const)), [bank]);

  const createSession = useCallback<ProgressContextValue["createSession"]>((input) => {
    const session: ExamSession = {
      id: uid("s_"),
      mode: input.mode,
      title: input.title,
      questionIds: input.questionIds,
      createdAt: Date.now(),
      timeLimitSec: input.timeLimitSec,
      answers: {},
      currentIndex: 0,
      elapsedSec: 0,
    };
    setProgress((p) => ({ ...p, sessions: [session, ...p.sessions].slice(0, MAX_SESSIONS) }));
    return session.id;
  }, []);

  const saveSession = useCallback((session: ExamSession) => {
    setProgress((p) => ({ ...p, sessions: p.sessions.map((s) => (s.id === session.id ? session : s)) }));
  }, []);

  const deleteSession = useCallback((id: string) => {
    setProgress((p) => ({ ...p, sessions: p.sessions.filter((s) => s.id !== id) }));
  }, []);

  const recordAnswer = useCallback((questionId: string, correct: boolean, timeMs: number) => {
    const today = dateKey();
    setProgress((p) => ({
      ...p,
      questionStats: { ...p.questionStats, [questionId]: updateStat(p.questionStats[questionId], correct, timeMs) },
      activity: { ...p.activity, [today]: (p.activity[today] ?? 0) + 1 },
    }));
  }, []);

  const finishSession = useCallback((session: ExamSession) => {
    const done: ExamSession = { ...session, completedAt: session.completedAt ?? Date.now() };
    setProgress((p) => {
      let questionStats = p.questionStats;
      let activity = p.activity;
      if (session.mode === "mock" && !session.completedAt) {
        // Mock answers are only scored at the end of the exam.
        questionStats = { ...p.questionStats };
        const today = dateKey();
        let count = 0;
        for (const qid of session.questionIds) {
          const a = session.answers[qid];
          if (!a?.selected) continue;
          questionStats[qid] = updateStat(questionStats[qid], a.correct, a.timeMs);
          count += 1;
        }
        activity = { ...p.activity, [today]: (p.activity[today] ?? 0) + count };
      }
      return { ...p, questionStats, activity, sessions: p.sessions.map((s) => (s.id === done.id ? done : s)) };
    });
  }, []);

  const toggleFavourite = useCallback((questionId: string) => {
    setProgress((p) => ({ ...p, favourites: toggleInList(p.favourites, questionId) }));
  }, []);
  const toggleDifficult = useCallback((questionId: string) => {
    setProgress((p) => ({ ...p, difficult: toggleInList(p.difficult, questionId) }));
  }, []);

  const setPlan = useCallback((plan: Partial<StudyPlan>) => {
    setProgress((p) => ({ ...p, plan: { ...p.plan, ...plan } }));
  }, []);

  const addQuestions = useCallback((questions: Question[]): ImportQuestionsResult => {
    const seedIds = new Set(SEED_QUESTIONS.map((q) => q.id));
    const result: ImportQuestionsResult = { added: 0, updated: 0, skipped: [] };
    const incoming = new Map<string, Question>();
    for (const q of questions) {
      if (seedIds.has(q.id)) {
        result.skipped.push(q.id);
        continue;
      }
      incoming.set(q.id, { ...q, source: "user" });
    }
    setProgress((p) => {
      const existing = new Map(p.customQuestions.map((q) => [q.id, q] as const));
      for (const [id, q] of incoming) existing.set(id, q);
      return { ...p, customQuestions: [...existing.values()] };
    });
    // Count against the state as it was when called (good enough for user feedback).
    const currentIds = new Set(progress.customQuestions.map((q) => q.id));
    for (const id of incoming.keys()) {
      if (currentIds.has(id)) result.updated += 1;
      else result.added += 1;
    }
    return result;
  }, [progress.customQuestions]);

  const deleteQuestion = useCallback((id: string) => {
    setProgress((p) => ({ ...p, customQuestions: p.customQuestions.filter((q) => q.id !== id) }));
  }, []);

  const importProgress = useCallback((raw: unknown): boolean => {
    const parsed = parseProgress(raw);
    if (!parsed) return false;
    setProgress(parsed);
    return true;
  }, []);

  const resetProgress = useCallback(() => setProgress(emptyProgress()), []);

  const value = useMemo<ProgressContextValue>(
    () => ({
      hydrated,
      progress,
      bank,
      bankMap,
      passMark: DEFAULT_PASS_MARK,
      createSession,
      saveSession,
      deleteSession,
      recordAnswer,
      finishSession,
      toggleFavourite,
      toggleDifficult,
      setPlan,
      addQuestions,
      deleteQuestion,
      importProgress,
      resetProgress,
    }),
    [hydrated, progress, bank, bankMap, createSession, saveSession, deleteSession, recordAnswer, finishSession, toggleFavourite, toggleDifficult, setPlan, addQuestions, deleteQuestion, importProgress, resetProgress],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside <ProgressProvider>");
  return ctx;
}
