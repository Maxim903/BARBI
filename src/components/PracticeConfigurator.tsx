"use client";

import { useMemo, useState } from "react";
import { AlarmClock, BookOpen, Check, Play, RotateCcw } from "lucide-react";
import type { FLKCategory, SessionMode, SubjectId } from "@/types";
import { useProgress } from "@/lib/progress-context";
import { buildQuestionIds, errorLogIds, filterPool, type QuestionFilter } from "@/lib/session-builder";
import { SECONDS_PER_QUESTION, SUBJECTS, subjectsByFlk } from "@/lib/subjects";
import { useStartSession } from "@/lib/use-start-session";
import { cn, formatClock } from "@/lib/utils";
import { FlkBadge, Loading, PageHeader } from "./ui";

const MODES: { id: SessionMode; title: string; text: string; icon: typeof BookOpen }[] = [
  { id: "practice", title: "Mode Étude", text: "Correction immédiate et explication détaillée de chaque option après chaque question.", icon: BookOpen },
  { id: "mock", title: "Examen Blanc", text: "Chronomètre officiel (1 min 42 s / question), marquage « flag for review », score à la fin.", icon: AlarmClock },
  { id: "review", title: "Révision des Erreurs", text: "Uniquement les questions ratées (répétition espacée) ou marquées comme difficiles.", icon: RotateCcw },
];

const FILTERS: { id: QuestionFilter; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "unseen", label: "Jamais vues" },
  { id: "incorrect", label: "Ratées" },
  { id: "difficult", label: "Difficiles" },
  { id: "favourites", label: "Favoris" },
];

const COUNT_PRESETS = [5, 10, 20, 45, 90];

export function PracticeConfigurator() {
  const { hydrated, bank, progress } = useProgress();
  const start = useStartSession();
  const [mode, setMode] = useState<SessionMode>("practice");
  const [selected, setSelected] = useState<Set<SubjectId>>(() => new Set(SUBJECTS.map((s) => s.id)));
  const [filter, setFilter] = useState<QuestionFilter>("all");
  const [count, setCount] = useState(10);

  const countsBySubject = useMemo(() => {
    const m = new Map<SubjectId, number>();
    for (const q of bank) m.set(q.subject, (m.get(q.subject) ?? 0) + 1);
    return m;
  }, [bank]);

  const reviewIds = useMemo(() => errorLogIds(bank, progress), [bank, progress]);
  const reviewInScope = useMemo(() => {
    const ids = new Set(reviewIds);
    return bank.filter((q) => ids.has(q.id) && selected.has(q.subject)).map((q) => q.id);
  }, [bank, reviewIds, selected]);

  const pool = useMemo(
    () => (mode === "review" ? reviewInScope.length : filterPool({ bank, progress, subjects: [...selected], filter }).length),
    [mode, reviewInScope, bank, progress, selected, filter],
  );

  if (!hydrated) return <Loading />;

  const effective = Math.min(count, pool);
  const toggle = (id: SubjectId) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const setFlk = (flk: FLKCategory, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const s of subjectsByFlk(flk)) {
        if (on) next.add(s.id);
        else next.delete(s.id);
      }
      return next;
    });

  const launch = () => {
    if (mode === "review") {
      const ids = reviewInScope.slice(0, effective);
      start("review", ids, `Révision des erreurs — ${ids.length} questions`);
      return;
    }
    const ids = buildQuestionIds({ bank, progress, subjects: [...selected], count: effective, filter });
    const flks = new Set(SUBJECTS.filter((s) => selected.has(s.id)).map((s) => s.flk));
    const scope = flks.size === 2 ? "FLK1 + FLK2" : [...flks][0] ?? "";
    start(mode, ids, `${mode === "mock" ? "Examen blanc" : "Session d'étude"} ${scope} — ${ids.length} questions`);
  };

  return (
    <div>
      <PageHeader title="Configurer une session" subtitle="Choisissez le mode, les matières et le volume. Les questions jamais vues et celles à revoir sont proposées en priorité." />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Mode */}
          <section>
            <h2 className="label">1 · Mode</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {MODES.map(({ id, title, text, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  aria-pressed={mode === id}
                  className={cn(
                    "card p-4 text-left transition hover:border-royal/50",
                    mode === id && "border-royal ring-2 ring-royal/20",
                  )}
                >
                  <Icon className={cn("h-5 w-5", mode === id ? "text-royal" : "text-slate-500")} />
                  <p className="mt-2 font-semibold">{title}</p>
                  <p className="mt-1 text-xs text-slate-600">{text}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Subjects */}
          <section>
            <h2 className="label">2 · Matières</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {(["FLK1", "FLK2"] as FLKCategory[]).map((flk) => {
                const subs = subjectsByFlk(flk);
                const all = subs.every((s) => selected.has(s.id));
                return (
                  <div key={flk} className="card p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <FlkBadge flk={flk} />
                      <button type="button" className="text-xs font-semibold text-royal hover:underline" onClick={() => setFlk(flk, !all)}>
                        {all ? "Tout désélectionner" : "Tout sélectionner"}
                      </button>
                    </div>
                    <ul className="space-y-1">
                      {subs.map((s) => {
                        const on = selected.has(s.id);
                        const n = countsBySubject.get(s.id) ?? 0;
                        return (
                          <li key={s.id}>
                            <button
                              type="button"
                              onClick={() => toggle(s.id)}
                              aria-pressed={on}
                              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-slate-50"
                            >
                              <span
                                className={cn(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                                  on ? "border-royal bg-royal text-white" : "border-slate-300",
                                )}
                              >
                                {on && <Check className="h-3 w-3" />}
                              </span>
                              <span className="flex-1">{s.name}</span>
                              <span className={cn("text-xs tabular-nums", n ? "text-slate-500" : "text-slate-300")}>{n}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Filter & count */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className={cn("card p-4", mode === "review" && "opacity-50")}>
              <h2 className="label">3 · Filtre</h2>
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    disabled={mode === "review"}
                    onClick={() => setFilter(f.id)}
                    className={cn("chip border px-3 py-1", filter === f.id ? "border-royal bg-royal text-white" : "border-slate-300 bg-white text-slate-700")}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="card p-4">
              <h2 className="label">4 · Nombre de questions</h2>
              <div className="flex flex-wrap items-center gap-2">
                {COUNT_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCount(n)}
                    className={cn("chip border px-3 py-1 tabular-nums", count === n ? "border-royal bg-royal text-white" : "border-slate-300 bg-white text-slate-700")}
                  >
                    {n}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={count}
                  onChange={(e) => setCount(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
                  className="input w-20"
                  aria-label="Nombre de questions personnalisé"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="card h-fit p-5 lg:sticky lg:top-20">
          <h2 className="font-semibold">Récapitulatif</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <Row label="Mode" value={MODES.find((m) => m.id === mode)?.title ?? ""} />
            <Row label="Matières" value={`${selected.size} / ${SUBJECTS.length}`} />
            <Row label="Questions disponibles" value={pool} />
            <Row label="Questions de la session" value={effective} />
            {mode === "mock" && <Row label="Durée allouée" value={formatClock(effective * SECONDS_PER_QUESTION)} />}
          </dl>
          {mode === "review" && reviewIds.length === 0 && (
            <p className="mt-4 rounded-lg bg-success-50 p-3 text-xs text-success">Votre carnet d&apos;erreurs est vide.</p>
          )}
          {pool > 0 && count > pool && (
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
              Seulement {pool} question(s) correspondent à vos critères. Importez davantage de QCM dans la banque pour des sessions plus longues.
            </p>
          )}
          <button type="button" className="btn-primary mt-5 w-full" disabled={effective === 0 || selected.size === 0} onClick={launch}>
            <Play className="h-4 w-4" /> Commencer
          </button>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
