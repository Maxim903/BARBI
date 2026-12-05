"use client";

import { useState } from "react";
import { CheckCircle2, ExternalLink, GitCommitHorizontal, HardDrive, KeyRound, Loader2, Lock, XCircle } from "lucide-react";
import type { Question } from "@/types";
import type { RepoSaveResult } from "@/lib/repo-store-types";
import { useRepoStore } from "@/lib/use-repo-store";

/**
 * "Enregistrer dans data/questions": persists questions in the repository so they
 * become part of the built-in bank on every device after the next deployment.
 */
export function RepoSaveBox({
  questions,
  onSaved,
  title = "Enregistrer dans data/questions",
}: {
  questions: Question[];
  onSaved?: (result: RepoSaveResult) => void;
  title?: string;
}) {
  const { info, secret, setSecret, save } = useRepoStore();
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RepoSaveResult | null>(null);

  if (!info) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-4 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Vérification de l&apos;enregistrement dans le dépôt…
      </div>
    );
  }

  const run = async () => {
    setBusy(true);
    setResult(null);
    const r = await save(questions);
    setBusy(false);
    setResult(r);
    if (r.ok) onSaved?.(r);
  };

  const Icon = info.mode === "github" ? GitCommitHorizontal : info.mode === "local" ? HardDrive : Lock;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-navy p-2 text-white">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold">{title}</p>
          {info.mode === "github" && (
            <p className="mt-0.5 text-slate-600">
              Crée un commit sur <code className="rounded bg-white px-1">{info.repo}</code> (branche <code className="rounded bg-white px-1">{info.branch}</code>).
              Vercel redéploie automatiquement : les questions seront disponibles sur tous vos appareils dans 1 à 2 minutes.
            </p>
          )}
          {info.mode === "local" && (
            <p className="mt-0.5 text-slate-600">
              Mode développement : les fichiers sont écrits dans <code className="rounded bg-white px-1">data/questions/imported/</code>. Il vous restera à faire{" "}
              <code className="rounded bg-white px-1">git add</code>, <code className="rounded bg-white px-1">commit</code> et{" "}
              <code className="rounded bg-white px-1">push</code>.
            </p>
          )}
          {info.mode === "disabled" && <p className="mt-0.5 text-slate-600">Indisponible. {info.reason} Voir la section « Enregistrement dans le dépôt » du README.</p>}
        </div>
      </div>

      {info.mode === "github" && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="relative min-w-48 flex-1">
            <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="password"
              className="input pl-9"
              placeholder="Mot de passe administrateur (ADMIN_SECRET)"
              value={secret}
              onChange={(e) => setSecret(e.target.value, remember)}
              autoComplete="current-password"
              aria-label="Mot de passe administrateur"
            />
          </div>
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => {
                setRemember(e.target.checked);
                setSecret(secret, e.target.checked);
              }}
            />
            Mémoriser sur cet appareil
          </label>
        </div>
      )}

      {info.mode !== "disabled" && (
        <button
          type="button"
          className="btn-primary mt-3"
          onClick={run}
          disabled={busy || questions.length === 0 || (info.mode === "github" && !secret)}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
          {info.mode === "github" ? `Pousser ${questions.length} question(s) sur GitHub` : `Écrire ${questions.length} question(s) dans data/questions`}
        </button>
      )}

      {result && result.ok && (
        <div className="mt-3 rounded-lg bg-success-50 p-3 text-sm text-success" role="status">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4" /> {result.added} ajoutée(s), {result.updated} mise(s) à jour
            {result.skipped.length > 0 && `, ${result.skipped.length} ignorée(s) (id réservés)`}.
          </p>
          <p className="mt-1 text-xs">Fichiers : {result.files.join(", ")}</p>
          {result.commitUrl && (
            <a href={result.commitUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold underline">
              Voir le commit <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}
      {result && !result.ok && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-danger-50 p-3 text-sm text-danger" role="alert">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" /> {result.error}
        </p>
      )}
    </div>
  );
}
