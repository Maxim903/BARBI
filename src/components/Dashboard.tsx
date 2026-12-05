"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  AlarmClock,
  ArrowRight,
  CalendarClock,
  Flame,
  History,
  ListChecks,
  RotateCcw,
  Target,
  Timer,
  TrendingDown,
  Zap,
} from "lucide-react";
import type { FLKCategory } from "@/types";
import { useProgress } from "@/lib/progress-context";
import { buildQuestionIds, errorLogIds } from "@/lib/session-builder";
import { computeOverview, recentActivity } from "@/lib/stats";
import { SUBJECT_IDS, getSubject, subjectsByFlk } from "@/lib/subjects";
import { useStartSession } from "@/lib/use-start-session";
import { cn, daysBetween, formatDuration } from "@/lib/utils";
import { EmptyState, FlkBadge, Loading, PageHeader, ProgressBar, StatCard } from "./ui";

export function Dashboard() {
  const { hydrated, progress, bank, passMark } = useProgress();
  const start = useStartSession();
  const overview = useMemo(() => computeOverview(progress, bank), [progress, bank]);
  const errors = useMemo(() => errorLogIds(bank, progress), [bank, progress]);
  const activity = useMemo(() => recentActivity(progress.activity, 28), [progress.activity]);
  const unfinished = progress.sessions.find((s) => !s.completedAt);

  if (!hydrated) return <Loading />;

  const target = progress.plan.targetScore;
  const daysLeft = progress.plan.examDate ? daysBetween(new Date(), new Date(`${progress.plan.examDate}T00:00:00`)) : null;
  const weakest = overview.bySubject
    .filter((s) => s.attempts >= 3)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);
  const goalPct = Math.min(100, Math.round((overview.todayCount / Math.max(1, progress.plan.dailyGoal)) * 100));

  const quickPractice = () =>
    start("practice", buildQuestionIds({ bank, progress, subjects: [...SUBJECT_IDS], count: 10, filter: "all" }), "Entraînement rapide — 10 questions");
  const quickMock = () => {
    const n = Math.min(90, bank.length);
    start("mock", buildQuestionIds({ bank, progress, subjects: [...SUBJECT_IDS], count: n, filter: "all" }), `Examen blanc mixte — ${n} questions`);
  };

  return (
    <div>
      <PageHeader
        title="Personal Study Plan"
        subtitle="Vue d'ensemble de votre préparation au SQE1. Identifiez vos points faibles et concentrez vos révisions là où elles comptent."
        actions={
          <Link href="/practice" className="btn-primary">
            Nouvelle session <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {unfinished && (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 border-royal/30 bg-royal-50 p-4">
          <div className="flex items-center gap-3 text-sm">
            <History className="h-5 w-5 text-royal" />
            <span>
              Session en cours : <strong>{unfinished.title}</strong> ({Object.keys(unfinished.answers).length}/{unfinished.questionIds.length} répondues)
            </span>
          </div>
          <Link href={`/exam/${unfinished.id}`} className="btn-primary">
            Reprendre
          </Link>
        </div>
      )}

      {/* KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Taux de réussite"
          value={overview.totalAttempts ? `${overview.accuracy}%` : "—"}
          hint={`Objectif ${target}% · seuil SQE1 ≈ ${passMark}%`}
          icon={Target}
          tone={overview.totalAttempts === 0 ? "default" : overview.accuracy >= passMark ? "success" : "danger"}
        />
        <StatCard
          label="Questions traitées"
          value={overview.totalAttempts}
          hint={`${overview.uniqueSeen} / ${overview.bankSize} questions uniques vues`}
          icon={ListChecks}
          tone="royal"
        />
        <StatCard
          label="Série quotidienne"
          value={`${overview.streak} j`}
          hint={`Record : ${overview.bestStreak} j · aujourd'hui : ${overview.todayCount}`}
          icon={Flame}
          tone={overview.streak > 0 ? "success" : "default"}
        />
        <StatCard
          label="Temps moyen / question"
          value={overview.totalAttempts ? formatDuration(overview.avgTimeMs) : "—"}
          hint="Cible examen : 1 min 42 s"
          icon={Timer}
          tone={overview.avgTimeMs > 102_000 ? "danger" : "default"}
        />
      </section>

      {/* Quick start */}
      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <QuickCard icon={Zap} title="Entraînement rapide" text="10 questions toutes matières, correction immédiate." onClick={quickPractice} cta="Démarrer" />
        <QuickCard
          icon={AlarmClock}
          title="Examen blanc"
          text={`${Math.min(90, bank.length)} questions chronométrées (1 min 42 s / question), comme le vrai SQE1.`}
          onClick={quickMock}
          cta="Lancer le chrono"
        />
        <QuickCard
          icon={RotateCcw}
          title="Carnet d'erreurs"
          text={errors.length ? `${errors.length} question(s) ratée(s) ou marquée(s) difficile(s) à retravailler.` : "Aucune erreur à revoir pour l'instant. Bravo !"}
          onClick={() => start("review", errors, `Révision des erreurs — ${errors.length} questions`)}
          cta="Réviser"
          disabled={errors.length === 0}
        />
      </section>

      {/* FLK breakdown */}
      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        {(["FLK1", "FLK2"] as FLKCategory[]).map((flk) => (
          <FlkPanel key={flk} flk={flk} overview={overview} target={target} />
        ))}
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Weak spots */}
        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <TrendingDown className="h-4 w-4 text-danger" /> Points faibles
          </h2>
          {weakest.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Répondez à au moins 3 questions dans une matière pour voir vos points faibles.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {weakest.map((s) => (
                <li key={s.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{getSubject(s.id).shortName}</span>
                    <span className="font-semibold tabular-nums">{s.accuracy}%</span>
                  </div>
                  <ProgressBar value={s.accuracy} target={target} />
                </li>
              ))}
            </ul>
          )}
          {weakest.length > 0 && (
            <button
              type="button"
              className="btn-secondary mt-4 w-full"
              onClick={() =>
                start(
                  "practice",
                  buildQuestionIds({ bank, progress, subjects: weakest.map((w) => w.id), count: 15, filter: "all" }),
                  "Ciblage des points faibles",
                )
              }
            >
              Cibler ces matières
            </button>
          )}
        </div>

        {/* Plan */}
        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <CalendarClock className="h-4 w-4 text-royal" /> Compte à rebours
          </h2>
          {daysLeft === null ? (
            <p className="mt-3 text-sm text-slate-500">
              Définissez la date de votre examen dans le{" "}
              <Link href="/plan" className="font-medium text-royal underline">
                plan d&apos;étude
              </Link>
              .
            </p>
          ) : (
            <div className="mt-3">
              <p className="text-4xl font-semibold tabular-nums">{Math.max(0, daysLeft)}</p>
              <p className="text-sm text-slate-500">
                jour(s) avant l&apos;examen ({new Date(`${progress.plan.examDate}T00:00:00`).toLocaleDateString("fr-FR", { dateStyle: "long" })})
              </p>
            </div>
          )}
          <div className="mt-5">
            <div className="mb-1 flex justify-between text-sm">
              <span>Objectif du jour</span>
              <span className="tabular-nums">
                {overview.todayCount} / {progress.plan.dailyGoal}
              </span>
            </div>
            <ProgressBar value={goalPct} tone={goalPct >= 100 ? "success" : "royal"} />
          </div>
        </div>

        {/* Activity */}
        <div className="card p-5">
          <h2 className="font-semibold">Régularité — 4 dernières semaines</h2>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {activity.map((d) => (
              <div
                key={d.key}
                title={`${d.key} : ${d.count} question(s)`}
                className={cn(
                  "aspect-square rounded",
                  d.count === 0 && "bg-slate-100",
                  d.count > 0 && d.count < 10 && "bg-blue-200",
                  d.count >= 10 && d.count < 30 && "bg-blue-400",
                  d.count >= 30 && "bg-royal",
                )}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-slate-500">
            Moins <span className="h-3 w-3 rounded bg-slate-100" />
            <span className="h-3 w-3 rounded bg-blue-200" />
            <span className="h-3 w-3 rounded bg-blue-400" />
            <span className="h-3 w-3 rounded bg-royal" /> Plus
          </div>
        </div>
      </section>

      {overview.totalAttempts === 0 && (
        <div className="mt-6">
          <EmptyState icon={Zap} title="Bienvenue sur MySQE Prep">
            Commencez par un entraînement rapide pour alimenter votre tableau de bord. Toutes vos données sont enregistrées
            localement dans ce navigateur ; pensez à exporter une sauvegarde depuis le plan d&apos;étude.
          </EmptyState>
        </div>
      )}
    </div>
  );
}

function QuickCard({
  icon: Icon,
  title,
  text,
  cta,
  onClick,
  disabled,
}: {
  icon: typeof Zap;
  title: string;
  text: string;
  cta: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="card flex flex-col p-5">
      <div className="flex items-center gap-2">
        <span className="rounded-lg bg-navy p-2 text-white">
          <Icon className="h-4 w-4" />
        </span>
        <h3 className="font-semibold">{title}</h3>
      </div>
      <p className="mt-2 flex-1 text-sm text-slate-600">{text}</p>
      <button type="button" className="btn-secondary mt-4" onClick={onClick} disabled={disabled}>
        {cta} <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function FlkPanel({ flk, overview, target }: { flk: FLKCategory; overview: ReturnType<typeof computeOverview>; target: number }) {
  const agg = overview.byFlk[flk];
  const subjects = subjectsByFlk(flk);
  const statMap = new Map(overview.bySubject.map((s) => [s.id, s]));
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <FlkBadge flk={flk} /> Functioning Legal Knowledge {flk === "FLK1" ? "1" : "2"}
        </h2>
        <span className="text-2xl font-semibold tabular-nums">{agg.attempts ? `${agg.accuracy}%` : "—"}</span>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {agg.seen}/{agg.available} questions vues · {agg.attempts} tentatives · le trait vertical indique votre objectif ({target}%)
      </p>
      <ul className="mt-4 space-y-3">
        {subjects.map((subj) => {
          const s = statMap.get(subj.id);
          const attempts = s?.attempts ?? 0;
          return (
            <li key={subj.id}>
              <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate">
                  {subj.name}
                  {subj.transversal && <span className="ml-1 text-xs text-slate-400">(transversal)</span>}
                </span>
                <span className="shrink-0 tabular-nums text-slate-600">
                  {attempts ? `${s?.accuracy}%` : "—"} <span className="text-xs text-slate-400">· {s?.available ?? 0} Q</span>
                </span>
              </div>
              <ProgressBar value={attempts ? (s?.accuracy ?? 0) : 0} target={target} tone={attempts ? "auto" : "slate"} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
