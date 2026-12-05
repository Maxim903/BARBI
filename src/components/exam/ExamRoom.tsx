"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Flag,
  Grid3x3,
  Highlighter,
  LogOut,
  Star,
  ThumbsDown,
  Timer,
  X,
} from "lucide-react";
import { OPTION_KEYS, type AnswerRecord, type ExamSession, type OptionKey } from "@/types";
import { useProgress } from "@/lib/progress-context";
import { getSubject } from "@/lib/subjects";
import { cn, formatClock } from "@/lib/utils";
import { EmptyState, FlkBadge, Loading } from "../ui";
import { HighlightableText, type Range } from "./HighlightableText";
import { ExplanationPanel, OptionList } from "./OptionList";
import { SessionResults } from "./SessionResults";

export function ExamRoom({ sessionId }: { sessionId: string }) {
  const { hydrated, progress } = useProgress();
  if (!hydrated) return <Loading label="Préparation de la salle d'examen…" />;
  const stored = progress.sessions.find((s) => s.id === sessionId);
  if (!stored) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState icon={AlertTriangle} title="Session introuvable">
          Cette session n&apos;existe pas ou a été supprimée.{" "}
          <Link href="/practice" className="font-medium text-royal underline">
            Configurer une nouvelle session
          </Link>
        </EmptyState>
      </div>
    );
  }
  if (stored.completedAt) return <SessionResults session={stored} />;
  return <ActiveExam key={stored.id} initial={stored} />;
}

function blankAnswer(questionId: string): AnswerRecord {
  return { questionId, selected: null, correct: false, timeMs: 0, flagged: false };
}

const MODE_LABEL = { practice: "Mode Étude", mock: "Examen Blanc", review: "Révision des erreurs" } as const;

function ActiveExam({ initial }: { initial: ExamSession }) {
  const { bankMap, saveSession, finishSession, recordAnswer, progress, toggleDifficult, toggleFavourite } = useProgress();
  const [session, setSession] = useState<ExamSession>(initial);
  const [elapsed, setElapsed] = useState(initial.elapsedSec);
  const [pending, setPending] = useState<OptionKey | null>(null);
  const [struck, setStruck] = useState<Record<string, OptionKey[]>>({});
  const [highlights, setHighlights] = useState<Record<string, Range[]>>({});
  const [highlightMode, setHighlightMode] = useState(false);
  const [showNav, setShowNav] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);

  const qStart = useRef(Date.now());
  const finished = useRef(false);
  const sessionRef = useRef(session);
  const elapsedRef = useRef(elapsed);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);
  useEffect(() => {
    elapsedRef.current = elapsed;
  }, [elapsed]);

  const isMock = session.mode === "mock";
  const ids = session.questionIds;
  const idx = Math.min(session.currentIndex, ids.length - 1);
  const qid = ids[idx] ?? "";
  const question = bankMap.get(qid);
  const answer = session.answers[qid];
  const revealed = !isMock && !!answer?.selected;
  const selected = isMock ? (answer?.selected ?? null) : (answer?.selected ?? pending);
  const limit = session.timeLimitSec ?? 0;
  const remaining = limit - elapsed;
  const isLast = idx === ids.length - 1;

  // ── Persistence ────────────────────────────────────────────
  useEffect(() => {
    if (!finished.current) saveSession({ ...session, elapsedSec: elapsedRef.current });
  }, [session, saveSession]);

  useEffect(() => {
    const t = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (elapsed % 10 === 0 && !finished.current) saveSession({ ...sessionRef.current, elapsedSec: elapsed });
  }, [elapsed, saveSession]);

  useEffect(
    () => () => {
      if (!finished.current) saveSession({ ...sessionRef.current, elapsedSec: elapsedRef.current });
    },
    [saveSession],
  );

  // ── Actions ────────────────────────────────────────────────
  const withCurrentTime = useCallback(
    (s: ExamSession, delta: number): ExamSession => {
      if (s.mode !== "mock") return s;
      const cur = s.questionIds[s.currentIndex];
      if (!cur) return s;
      const a = s.answers[cur] ?? blankAnswer(cur);
      return { ...s, answers: { ...s.answers, [cur]: { ...a, timeMs: a.timeMs + delta } } };
    },
    [],
  );

  const goTo = useCallback(
    (i: number) => {
      if (i < 0 || i >= ids.length) return;
      const delta = Date.now() - qStart.current;
      setSession((prev) => ({ ...withCurrentTime(prev, delta), currentIndex: i }));
      qStart.current = Date.now();
      setPending(null);
      setShowNav(false);
    },
    [ids.length, withCurrentTime],
  );

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const delta = Date.now() - qStart.current;
    finishSession({ ...withCurrentTime(sessionRef.current, delta), elapsedSec: elapsedRef.current });
  }, [finishSession, withCurrentTime]);

  const selectOption = useCallback(
    (key: OptionKey) => {
      if (!question || revealed) return;
      setStruck((s) => ({ ...s, [qid]: (s[qid] ?? []).filter((k) => k !== key) }));
      if (isMock) {
        setSession((prev) => {
          const a = prev.answers[qid] ?? blankAnswer(qid);
          return { ...prev, answers: { ...prev.answers, [qid]: { ...a, selected: key, correct: key === question.correct } } };
        });
      } else {
        setPending(key);
      }
    },
    [question, revealed, isMock, qid],
  );

  const validate = useCallback(() => {
    if (!question || isMock || revealed || !pending) return;
    const timeMs = Date.now() - qStart.current;
    const correct = pending === question.correct;
    const flagged = answer?.flagged ?? false;
    setSession((prev) => ({
      ...prev,
      answers: { ...prev.answers, [qid]: { questionId: qid, selected: pending, correct, timeMs, flagged } },
    }));
    recordAnswer(qid, correct, timeMs);
    setPending(null);
  }, [question, isMock, revealed, pending, answer, qid, recordAnswer]);

  const toggleFlag = useCallback(() => {
    if (!qid) return;
    setSession((prev) => {
      const a = prev.answers[qid] ?? blankAnswer(qid);
      return { ...prev, answers: { ...prev.answers, [qid]: { ...a, flagged: !a.flagged } } };
    });
  }, [qid]);

  const next = useCallback(() => {
    if (isLast) {
      if (isMock) setConfirmEnd(true);
      else finish();
    } else goTo(idx + 1);
  }, [isLast, isMock, finish, goTo, idx]);

  // Auto-submit when the mock timer runs out.
  useEffect(() => {
    if (isMock && limit > 0 && elapsed >= limit) finish();
  }, [isMock, limit, elapsed, finish]);

  // ── Keyboard shortcuts ─────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      const letterIdx = OPTION_KEYS.indexOf(k as OptionKey);
      const numIdx = ["1", "2", "3", "4", "5"].indexOf(e.key);
      const optIdx = letterIdx >= 0 ? letterIdx : numIdx;
      if (optIdx >= 0) {
        const key = OPTION_KEYS[optIdx];
        if (key) selectOption(key);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (!isMock && !revealed) validate();
        else next();
      } else if (k === "F") toggleFlag();
      else if (e.key === "ArrowRight" && (isMock || revealed)) goTo(idx + 1);
      else if (e.key === "ArrowLeft") goTo(idx - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectOption, validate, next, toggleFlag, goTo, idx, isMock, revealed]);

  const answeredCount = ids.filter((id) => session.answers[id]?.selected).length;
  const flaggedCount = ids.filter((id) => session.answers[id]?.flagged).length;
  const subject = question ? getSubject(question.subject) : null;

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      {/* Top bar */}
      <header className="sticky top-0 z-20 bg-navy text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2.5">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-slate-300 hover:bg-white/10 hover:text-white"
            title="Quitter (la session reste reprenable)"
          >
            <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Quitter</span>
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{session.title}</p>
            <p className="text-xs text-slate-400">{MODE_LABEL[session.mode]}</p>
          </div>
          <span className="text-sm tabular-nums text-slate-300">
            Question <strong className="text-white">{idx + 1}</strong> / {ids.length}
          </span>
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-sm tabular-nums",
              isMock && remaining <= 300 ? "animate-pulse bg-danger text-white" : "bg-white/10",
            )}
            aria-live="off"
            title={isMock ? "Temps restant" : "Temps écoulé"}
          >
            <Timer className="h-4 w-4" />
            {isMock ? formatClock(remaining) : formatClock(elapsed)}
          </span>
          <button type="button" onClick={() => setShowNav((v) => !v)} className="btn rounded-md bg-white/10 px-2.5 py-1 text-white hover:bg-white/20">
            <Grid3x3 className="h-4 w-4" /> <span className="hidden sm:inline">Navigation</span>
          </button>
          {isMock && (
            <button type="button" onClick={() => setConfirmEnd(true)} className="btn rounded-md bg-royal px-3 py-1 text-white hover:bg-blue-700">
              Terminer l&apos;examen
            </button>
          )}
        </div>
        <div className="h-1 bg-white/10">
          <div className="h-full bg-royal transition-all" style={{ width: `${((idx + 1) / ids.length) * 100}%` }} />
        </div>
      </header>

      {/* Navigator */}
      {showNav && (
        <div className="border-b border-slate-200 bg-white shadow-sm">
          <div className="mx-auto max-w-6xl px-4 py-4">
            <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span>
                {answeredCount}/{ids.length} répondues · {flaggedCount} marquée(s)
              </span>
              <Legend cls="bg-navy" label="Répondue" />
              {!isMock && <Legend cls="bg-success" label="Juste" />}
              {!isMock && <Legend cls="bg-danger" label="Fausse" />}
              <Legend cls="bg-white border border-slate-300" label="Non répondue" />
              <span className="flex items-center gap-1">
                <Flag className="h-3 w-3 fill-amber-400 text-amber-500" /> Marquée
              </span>
              <button type="button" onClick={() => setShowNav(false)} className="ml-auto rounded p-1 hover:bg-slate-100" aria-label="Fermer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-15 md:grid-cols-[repeat(18,minmax(0,1fr))]">
              {ids.map((id, i) => {
                const a = session.answers[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => goTo(i)}
                    className={cn(
                      "relative h-9 rounded-md text-xs font-semibold tabular-nums transition",
                      !a?.selected && "border border-slate-300 bg-white text-slate-700 hover:border-royal",
                      a?.selected && isMock && "bg-navy text-white",
                      a?.selected && !isMock && (a.correct ? "bg-success text-white" : "bg-danger text-white"),
                      i === idx && "ring-2 ring-royal ring-offset-1",
                    )}
                    aria-label={`Question ${i + 1}${a?.flagged ? " (marquée)" : ""}`}
                  >
                    {i + 1}
                    {a?.flagged && <Flag className="absolute -right-1 -top-1 h-3 w-3 fill-amber-400 text-amber-500" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Question */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        {!question ? (
          <EmptyState icon={AlertTriangle} title="Question indisponible">
            Cette question a été supprimée de la banque. Passez à la suivante.
          </EmptyState>
        ) : (
          <article>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {subject && <FlkBadge flk={subject.flk} />}
              <span className="text-sm font-medium text-slate-600">{subject?.name}</span>
              {/* In mock mode the topic is hidden, as in the real exam. */}
              {!isMock && question.topic && <span className="text-sm text-slate-400">· {question.topic}</span>}
              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setHighlightMode((v) => !v)}
                  className={cn("btn-ghost px-2.5 py-1.5", highlightMode && "bg-amber-100 text-amber-800 hover:bg-amber-100")}
                  title="Surligner : sélectionnez du texte dans le scénario"
                  aria-pressed={highlightMode}
                >
                  <Highlighter className="h-4 w-4" /> <span className="hidden sm:inline">Surligner</span>
                </button>
                {(highlights[qid]?.length ?? 0) > 0 && (
                  <button type="button" className="btn-ghost px-2 py-1.5 text-xs" onClick={() => setHighlights((h) => ({ ...h, [qid]: [] }))}>
                    Effacer
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleFlag}
                  className={cn("btn-ghost px-2.5 py-1.5", answer?.flagged && "bg-amber-50 text-amber-700 hover:bg-amber-100")}
                  aria-pressed={answer?.flagged ?? false}
                  title="Flag for review (F)"
                >
                  <Flag className={cn("h-4 w-4", answer?.flagged && "fill-amber-400")} />
                  <span className="hidden sm:inline">{answer?.flagged ? "Marquée" : "Marquer"}</span>
                </button>
              </div>
            </div>

            <div className="card p-6">
              <HighlightableText
                text={question.scenario}
                ranges={highlights[qid] ?? []}
                enabled={highlightMode}
                onAdd={(r) => setHighlights((h) => ({ ...h, [qid]: [...(h[qid] ?? []), r] }))}
                className="scenario-text font-serif text-[17px] leading-8 text-navy"
              />
              <p className="mt-5 border-t border-slate-100 pt-4 font-semibold text-navy">{question.question}</p>
            </div>

            {revealed && answer && (
              <div
                className={cn(
                  "mt-5 rounded-xl px-4 py-3 text-sm font-semibold",
                  answer.correct ? "bg-success-50 text-success" : "bg-danger-50 text-danger",
                )}
                role="status"
              >
                {answer.correct ? "Bonne réponse !" : `Réponse incorrecte — vous avez choisi ${answer.selected}, la bonne réponse était ${question.correct}.`}
              </div>
            )}

            <div className="mt-5">
              <OptionList
                question={question}
                selected={selected}
                revealed={revealed}
                struck={struck[qid]}
                onSelect={selectOption}
                onStrike={(k) =>
                  setStruck((s) => {
                    const cur = s[qid] ?? [];
                    return { ...s, [qid]: cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k] };
                  })
                }
              />
            </div>

            {revealed && answer && (
              <div className="mt-5 space-y-3">
                <ExplanationPanel question={question} />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={cn("btn-secondary", progress.difficult.includes(qid) && "border-rose-300 bg-rose-50 text-rose-700")}
                    onClick={() => toggleDifficult(qid)}
                  >
                    <ThumbsDown className="h-4 w-4" /> {progress.difficult.includes(qid) ? "Marquée difficile" : "Marquer comme difficile"}
                  </button>
                  <button
                    type="button"
                    className={cn("btn-secondary", progress.favourites.includes(qid) && "border-amber-300 bg-amber-50 text-amber-700")}
                    onClick={() => toggleFavourite(qid)}
                  >
                    <Star className={cn("h-4 w-4", progress.favourites.includes(qid) && "fill-amber-400")} /> Favori
                  </button>
                </div>
              </div>
            )}
          </article>
        )}
      </main>

      {/* Bottom bar */}
      <footer className="sticky bottom-0 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <button type="button" className="btn-secondary" onClick={() => goTo(idx - 1)} disabled={idx === 0}>
            <ArrowLeft className="h-4 w-4" /> Précédente
          </button>
          <p className="hidden text-xs text-slate-400 md:block">Raccourcis : A–E · Entrée · F (flag) · ← →</p>
          {!isMock && !revealed && question ? (
            <button type="button" className="btn-primary" onClick={validate} disabled={!pending}>
              Valider la réponse
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={next}>
              {isLast ? (isMock ? "Terminer l'examen" : "Voir les résultats") : "Suivante"} <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </footer>

      {confirmEnd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" role="dialog" aria-modal="true" aria-labelledby="end-title">
          <div className="card w-full max-w-md p-6">
            <h2 id="end-title" className="text-lg font-semibold">
              Terminer l&apos;examen ?
            </h2>
            <ul className="mt-3 space-y-1 text-sm text-slate-600">
              <li>
                <strong className="text-navy">{answeredCount}</strong> / {ids.length} questions répondues
              </li>
              {ids.length - answeredCount > 0 && (
                <li className="text-danger">{ids.length - answeredCount} question(s) sans réponse (comptées fausses)</li>
              )}
              {flaggedCount > 0 && <li className="text-amber-700">{flaggedCount} question(s) marquée(s) pour révision</li>}
              <li>Temps restant : {formatClock(remaining)}</li>
            </ul>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setConfirmEnd(false)}>
                Continuer
              </button>
              <button type="button" className="btn-primary" onClick={finish}>
                Remettre ma copie
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={cn("h-3 w-3 rounded-sm", cls)} /> {label}
    </span>
  );
}
