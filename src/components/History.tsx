"use client";

import Link from "next/link";
import { AlarmClock, BookOpen, ChevronRight, History as HistoryIcon, RotateCcw } from "lucide-react";
import type { SessionMode } from "@/types";
import { useProgress } from "@/lib/progress-context";
import { sessionReport } from "@/lib/stats";
import { cn, formatClock } from "@/lib/utils";
import { EmptyState, Loading, PageHeader } from "./ui";

const MODE_META: Record<SessionMode, { label: string; icon: typeof BookOpen }> = {
  practice: { label: "Étude", icon: BookOpen },
  mock: { label: "Examen blanc", icon: AlarmClock },
  review: { label: "Révision", icon: RotateCcw },
};

export function History() {
  const { hydrated, progress, bankMap, passMark } = useProgress();
  if (!hydrated) return <Loading />;

  const sessions = progress.sessions;
  const mocks = sessions.filter((s) => s.mode === "mock" && s.completedAt).slice(0, 12).reverse();

  return (
    <div>
      <PageHeader title="Historique des sessions" subtitle="Retrouvez vos sessions passées, leurs rapports détaillés et reprenez les sessions inachevées." />

      {mocks.length > 1 && (
        <section className="card mb-6 p-5">
          <h2 className="font-semibold">Évolution des examens blancs</h2>
          <div className="mt-4 flex h-40 items-end gap-2" role="img" aria-label="Scores des derniers examens blancs">
            {mocks.map((s) => {
              const r = sessionReport(s, bankMap);
              return (
                <Link key={s.id} href={`/exam/${s.id}`} className="group flex flex-1 flex-col items-center gap-1" title={`${s.title} : ${r.score}%`}>
                  <span className="text-xs font-semibold tabular-nums text-slate-600">{r.score}%</span>
                  <div className="relative w-full max-w-10 flex-1 rounded-t bg-slate-100">
                    <div
                      className={cn("absolute inset-x-0 bottom-0 rounded-t transition group-hover:opacity-80", r.score >= passMark ? "bg-success" : "bg-danger")}
                      style={{ height: `${r.score}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500">Vert : au-dessus du seuil indicatif de {passMark}% · Rouge : en dessous.</p>
        </section>
      )}

      {sessions.length === 0 ? (
        <EmptyState icon={HistoryIcon} title="Aucune session pour l'instant">
          <Link href="/practice" className="font-medium text-royal underline">
            Lancez votre première session
          </Link>{" "}
          pour commencer à suivre votre progression.
        </EmptyState>
      ) : (
        <ul className="card divide-y divide-slate-100">
          {sessions.map((s) => {
            const r = sessionReport(s, bankMap);
            const meta = MODE_META[s.mode];
            const Icon = meta.icon;
            return (
              <li key={s.id}>
                <Link href={`/exam/${s.id}`} className="flex items-center gap-4 p-4 hover:bg-slate-50">
                  <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{s.title}</p>
                    <p className="text-xs text-slate-500">
                      {meta.label} · {new Date(s.createdAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })} · {formatClock(s.elapsedSec)}
                    </p>
                  </div>
                  {s.completedAt ? (
                    <span className={cn("chip", r.score >= passMark ? "bg-success-50 text-success" : "bg-danger-50 text-danger")}>{r.score}%</span>
                  ) : (
                    <span className="chip bg-royal-50 text-royal">
                      En cours · {r.answered}/{r.total}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
