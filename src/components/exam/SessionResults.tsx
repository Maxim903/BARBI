"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Award, ChevronDown, Clock, Flag, LayoutDashboard, RotateCcw, Target, Trash2 } from "lucide-react";
import type { ExamSession } from "@/types";
import { useProgress } from "@/lib/progress-context";
import { sessionReport } from "@/lib/stats";
import { getSubject } from "@/lib/subjects";
import { useStartSession } from "@/lib/use-start-session";
import { cn, formatClock, formatDuration } from "@/lib/utils";
import { FlkBadge, ProgressBar, StatCard } from "../ui";
import { ExplanationPanel, OptionList } from "./OptionList";

type ReviewFilter = "all" | "incorrect" | "flagged";

export function SessionResults({ session }: { session: ExamSession }) {
  const { bankMap, passMark, progress, deleteSession } = useProgress();
  const router = useRouter();
  const start = useStartSession();
  const report = useMemo(() => sessionReport(session, bankMap), [session, bankMap]);
  const [filter, setFilter] = useState<ReviewFilter>(session.mode === "mock" ? "incorrect" : "all");
  const [open, setOpen] = useState<string | null>(null);

  const passed = report.score >= passMark;
  const target = progress.plan.targetScore;
  const incorrectIds = session.questionIds.filter((id) => !session.answers[id]?.correct);
  const visible = session.questionIds.filter((id) => {
    const a = session.answers[id];
    if (filter === "incorrect") return !a?.correct;
    if (filter === "flagged") return a?.flagged;
    return true;
  });

  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-navy text-white">
        <div className="mx-auto max-w-5xl px-4 py-10">
          <p className="text-sm text-blue-200">
            Rapport de session · {new Date(session.completedAt ?? session.createdAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold">{session.title}</h1>
          <div className="mt-6 flex flex-wrap items-end gap-6">
            <div>
              <p className="text-6xl font-semibold tabular-nums">{report.score}%</p>
              <p className="text-sm text-slate-300">
                {report.correct} / {report.total} bonnes réponses
              </p>
            </div>
            <span className={cn("chip px-3 py-1 text-sm", passed ? "bg-success text-white" : "bg-danger text-white")}>
              <Award className="h-4 w-4" />
              {passed ? `Au-dessus du seuil indicatif (${passMark}%)` : `Sous le seuil indicatif (${passMark}%)`}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Score" value={`${report.score}%`} hint={`Objectif personnel : ${target}%`} icon={Target} tone={report.score >= target ? "success" : "danger"} />
          <StatCard label="Répondues" value={`${report.answered}/${report.total}`} icon={RotateCcw} />
          <StatCard
            label="Temps total"
            value={formatClock(session.elapsedSec)}
            hint={report.answered ? `≈ ${formatDuration(report.totalTimeMs / Math.max(1, report.answered))} / question` : undefined}
            icon={Clock}
          />
          <StatCard label="Marquées" value={report.flagged} icon={Flag} />
        </section>

        <section className="card mt-6 p-5">
          <h2 className="font-semibold">Performance par matière</h2>
          <ul className="mt-4 space-y-3">
            {report.bySubject.map((s) => {
              const subj = getSubject(s.id);
              return (
                <li key={s.id}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2">
                      <FlkBadge flk={subj.flk} /> {subj.name}
                    </span>
                    <span className="tabular-nums">
                      {s.correct}/{s.total} · <strong>{s.score}%</strong>
                    </span>
                  </div>
                  <ProgressBar value={s.score} target={passMark} />
                </li>
              );
            })}
          </ul>
        </section>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/" className="btn-secondary">
            <LayoutDashboard className="h-4 w-4" /> Tableau de bord
          </Link>
          <button
            type="button"
            className="btn-primary"
            disabled={incorrectIds.length === 0}
            onClick={() => start("review", incorrectIds, `Retravailler — ${session.title}`)}
          >
            <RotateCcw className="h-4 w-4" /> Retravailler les {incorrectIds.length} erreur(s)
          </button>
          <button
            type="button"
            className="btn-ghost ml-auto text-danger hover:bg-danger-50 hover:text-danger"
            onClick={() => {
              if (window.confirm("Supprimer cette session de l'historique ? Les statistiques des questions sont conservées.")) {
                deleteSession(session.id);
                router.push("/history");
              }
            }}
          >
            <Trash2 className="h-4 w-4" /> Supprimer
          </button>
        </div>

        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Correction détaillée</h2>
            <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
              {(
                [
                  ["all", "Toutes"],
                  ["incorrect", "Erreurs"],
                  ["flagged", "Marquées"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={cn("rounded-md px-3 py-1 font-medium", filter === id ? "bg-white shadow-sm" : "text-slate-600")}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {visible.length === 0 && <p className="card p-6 text-center text-sm text-slate-500">Aucune question dans cette catégorie.</p>}
          <ol className="space-y-2">
            {visible.map((id) => {
              const q = bankMap.get(id);
              const a = session.answers[id];
              const n = session.questionIds.indexOf(id) + 1;
              const isOpen = open === id;
              if (!q) return null;
              return (
                <li key={id} className="card overflow-hidden">
                  <button type="button" onClick={() => setOpen(isOpen ? null : id)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-slate-50" aria-expanded={isOpen}>
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white",
                        a?.correct ? "bg-success" : a?.selected ? "bg-danger" : "bg-slate-400",
                      )}
                    >
                      {n}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{q.topic ?? getSubject(q.subject).name}</span>
                      <span className="block text-xs text-slate-500">
                        Votre réponse : {a?.selected ?? "—"} · Bonne réponse : {q.correct}
                        {a?.timeMs ? ` · ${formatDuration(a.timeMs)}` : ""}
                      </span>
                    </span>
                    {a?.flagged && <Flag className="h-4 w-4 fill-amber-400 text-amber-500" />}
                    <ChevronDown className={cn("h-4 w-4 text-slate-400 transition", isOpen && "rotate-180")} />
                  </button>
                  {isOpen && (
                    <div className="space-y-4 border-t border-slate-100 p-5">
                      <p className="font-serif text-[16px] leading-7">{q.scenario}</p>
                      <p className="font-semibold">{q.question}</p>
                      <OptionList question={q} selected={a?.selected ?? null} revealed />
                      <ExplanationPanel question={q} />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </main>
    </div>
  );
}
