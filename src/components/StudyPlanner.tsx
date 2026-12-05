"use client";

import { useMemo, useRef, useState } from "react";
import { CalendarDays, Download, Gauge, RefreshCcw, Upload } from "lucide-react";
import { useProgress } from "@/lib/progress-context";
import { computeOverview } from "@/lib/stats";
import { DEFAULT_PASS_MARK, SECONDS_PER_QUESTION } from "@/lib/subjects";
import { daysBetween, downloadJson, dateKey, formatClock } from "@/lib/utils";
import { Loading, PageHeader, ProgressBar } from "./ui";

export function StudyPlanner() {
  const { hydrated, progress, bank, setPlan, importProgress, resetProgress } = useProgress();
  const overview = useMemo(() => computeOverview(progress, bank), [progress, bank]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  if (!hydrated) return <Loading />;

  const { plan } = progress;
  const today = new Date();
  const examDate = plan.examDate ? new Date(`${plan.examDate}T00:00:00`) : null;
  const daysLeft = examDate ? daysBetween(today, examDate) : null;
  const remainingUnseen = Math.max(0, overview.bankSize - overview.uniqueSeen);
  const perDayToCover = daysLeft && daysLeft > 0 ? Math.ceil(remainingUnseen / daysLeft) : null;
  const projectedTotal = daysLeft && daysLeft > 0 ? overview.totalAttempts + daysLeft * plan.dailyGoal : null;
  const coverage = overview.bankSize ? Math.round((overview.uniqueSeen / overview.bankSize) * 100) : 0;

  const onImport = async (file: File) => {
    try {
      const data: unknown = JSON.parse(await file.text());
      if (!window.confirm("Remplacer toute votre progression actuelle par cette sauvegarde ?")) return;
      const ok = importProgress(data);
      setMessage(ok ? { tone: "ok", text: "Sauvegarde restaurée avec succès." } : { tone: "error", text: "Fichier invalide : ce n'est pas une sauvegarde MySQE Prep." });
    } catch {
      setMessage({ tone: "error", text: "Impossible de lire ce fichier JSON." });
    }
  };

  return (
    <div>
      <PageHeader title="Plan d'étude" subtitle="Fixez votre date d'examen et votre rythme quotidien, puis sauvegardez vos données." />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 font-semibold">
            <CalendarDays className="h-4 w-4 text-royal" /> Paramètres
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="exam-date" className="label">
                Date de l&apos;examen
              </label>
              <input
                id="exam-date"
                type="date"
                className="input"
                min={dateKey(today)}
                value={plan.examDate ?? ""}
                onChange={(e) => setPlan({ examDate: e.target.value || undefined })}
              />
            </div>
            <div>
              <label htmlFor="target" className="label">
                Score cible (%)
              </label>
              <input
                id="target"
                type="number"
                min={40}
                max={100}
                className="input"
                value={plan.targetScore}
                onChange={(e) => setPlan({ targetScore: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
              />
            </div>
            <div>
              <label htmlFor="goal" className="label">
                Questions / jour
              </label>
              <input
                id="goal"
                type="number"
                min={1}
                max={500}
                className="input"
                value={plan.dailyGoal}
                onChange={(e) => setPlan({ dailyGoal: Math.max(1, Math.min(500, Number(e.target.value) || 1)) })}
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Le seuil de réussite du SQE1 est fixé à chaque session par la SRA (historiquement entre 53 % et 60 %). Visez une marge de sécurité : 65 % et plus.
            Le seuil indicatif utilisé dans l&apos;application est {DEFAULT_PASS_MARK} %.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Metric label="Jours restants" value={daysLeft === null ? "—" : Math.max(0, daysLeft)} />
            <Metric label="Questions jamais vues" value={remainingUnseen} hint={perDayToCover ? `≈ ${perDayToCover} / jour pour tout couvrir` : undefined} />
            <Metric label="Volume projeté le jour J" value={projectedTotal ?? "—"} hint="au rythme quotidien fixé" />
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span>Couverture de la banque</span>
                <span className="tabular-nums">{coverage}%</span>
              </div>
              <ProgressBar value={coverage} tone="royal" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span>Taux de réussite vs objectif</span>
                <span className="tabular-nums">
                  {overview.accuracy}% / {plan.targetScore}%
                </span>
              </div>
              <ProgressBar value={overview.accuracy} target={plan.targetScore} />
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <Gauge className="h-4 w-4 text-royal" /> Format officiel SQE1
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
              <li>• 2 épreuves : FLK1 et FLK2</li>
              <li>• 180 questions SBA (90 par épreuve)</li>
              <li>• 153 minutes par épreuve ({formatClock(90 * SECONDS_PER_QUESTION)})</li>
              <li>• ≈ 1 min 42 s par question</li>
              <li>• Éthique testée de manière transversale</li>
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold">Sauvegarde des données</h2>
            <p className="mt-1 text-xs text-slate-500">
              Vos données sont stockées dans le navigateur (localStorage). Exportez-les régulièrement pour ne rien perdre ou pour changer d&apos;appareil.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" className="btn-secondary" onClick={() => downloadJson(`mysqe-backup-${dateKey()}.json`, progress)}>
                <Download className="h-4 w-4" /> Exporter (JSON)
              </button>
              <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" /> Importer une sauvegarde
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void onImport(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                className="btn-ghost text-danger hover:bg-danger-50 hover:text-danger"
                onClick={() => {
                  if (window.confirm("Effacer TOUTE la progression, l'historique et les questions ajoutées ? Cette action est irréversible.")) {
                    resetProgress();
                    setMessage({ tone: "ok", text: "Progression réinitialisée." });
                  }
                }}
              >
                <RefreshCcw className="h-4 w-4" /> Réinitialiser
              </button>
            </div>
            {message && (
              <p className={`mt-3 rounded-lg p-2 text-xs ${message.tone === "ok" ? "bg-success-50 text-success" : "bg-danger-50 text-danger"}`} role="status">
                {message.text}
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
