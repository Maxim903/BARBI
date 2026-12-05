"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Download, Search, Star, Trash2 } from "lucide-react";
import type { Difficulty, FLKCategory, SubjectId } from "@/types";
import { useProgress } from "@/lib/progress-context";
import { SEED_QUESTIONS } from "@/lib/seed-questions";
import { BOX_LABELS } from "@/lib/srs";
import { SUBJECTS, getSubject } from "@/lib/subjects";
import { cn, dateKey, downloadJson } from "@/lib/utils";
import { DifficultyBadge, EmptyState, FlkBadge } from "../ui";
import { ExplanationPanel, OptionList } from "../exam/OptionList";
import { RepoSaveBox } from "./RepoSaveBox";

const PAGE_SIZE = 25;
const SEED_IDS = new Set(SEED_QUESTIONS.map((q) => q.id));

export function BankExplorer() {
  const { bank, progress, toggleFavourite, deleteQuestion } = useProgress();
  const [query, setQuery] = useState("");
  const [flk, setFlk] = useState<FLKCategory | "all">("all");
  const [subject, setSubject] = useState<SubjectId | "all">("all");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [source, setSource] = useState<"all" | "seed" | "user">("all");
  const [status, setStatus] = useState<"all" | "unseen" | "wrong" | "fav">("all");
  const [open, setOpen] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const fav = new Set(progress.favourites);
    return bank.filter((item) => {
      const subj = getSubject(item.subject);
      if (flk !== "all" && subj.flk !== flk) return false;
      if (subject !== "all" && item.subject !== subject) return false;
      if (difficulty !== "all" && item.difficulty !== difficulty) return false;
      if (source !== "all" && (item.source ?? "seed") !== source) return false;
      const stat = progress.questionStats[item.id];
      if (status === "unseen" && stat) return false;
      if (status === "wrong" && !(stat && !stat.lastCorrect)) return false;
      if (status === "fav" && !fav.has(item.id)) return false;
      if (q) {
        const hay = `${item.id} ${item.topic ?? ""} ${item.scenario} ${item.question} ${(item.references ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bank, progress, query, flk, subject, difficulty, source, status]);

  // Custom questions that are not (yet) part of the deployed built-in bank.
  const localOnly = progress.customQuestions.filter((q) => !SEED_IDS.has(q.id));
  const subjectOptions = SUBJECTS.filter((s) => flk === "all" || s.flk === flk);

  return (
    <div>
      <div className="card mb-4 grid gap-3 p-4 md:grid-cols-6">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Rechercher (texte, sujet, arrêt…)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE_SIZE);
            }}
            aria-label="Rechercher"
          />
        </div>
        <select className="input" value={flk} onChange={(e) => { setFlk(e.target.value as FLKCategory | "all"); setSubject("all"); }} aria-label="FLK">
          <option value="all">FLK1 + FLK2</option>
          <option value="FLK1">FLK1</option>
          <option value="FLK2">FLK2</option>
        </select>
        <select className="input" value={subject} onChange={(e) => setSubject(e.target.value as SubjectId | "all")} aria-label="Matière">
          <option value="all">Toutes les matières</option>
          {subjectOptions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.shortName}
            </option>
          ))}
        </select>
        <select className="input" value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty | "all")} aria-label="Difficulté">
          <option value="all">Toute difficulté</option>
          <option value="easy">Facile</option>
          <option value="medium">Moyen</option>
          <option value="hard">Difficile</option>
        </select>
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Statut">
          <option value="all">Tous statuts</option>
          <option value="unseen">Jamais vues</option>
          <option value="wrong">Dernière réponse fausse</option>
          <option value="fav">Favoris</option>
        </select>
        <div className="flex flex-wrap items-center gap-2 md:col-span-6">
          {(["all", "seed", "user"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSource(s)}
              className={cn("chip border px-3 py-1", source === s ? "border-royal bg-royal text-white" : "border-slate-300 bg-white text-slate-700")}
            >
              {s === "all" ? "Toutes sources" : s === "seed" ? "Banque intégrée" : "Mes questions"}
            </button>
          ))}
          <span className="ml-auto text-sm text-slate-500">{filtered.length} résultat(s)</span>
          {progress.customQuestions.length > 0 && (
            <button
              type="button"
              className="btn-ghost px-2 py-1 text-xs"
              onClick={() => downloadJson(`mysqe-my-questions-${dateKey()}.json`, { questions: progress.customQuestions })}
            >
              <Download className="h-3.5 w-3.5" /> Exporter mes questions
            </button>
          )}
        </div>
      </div>

      {localOnly.length > 0 && (
        <details className="card mb-4 p-4">
          <summary className="cursor-pointer text-sm font-semibold">
            {localOnly.length} question(s) stockée(s) uniquement dans ce navigateur — les enregistrer dans le dépôt
          </summary>
          <div className="mt-3">
            <RepoSaveBox questions={localOnly} title="Publier mes questions locales dans data/questions" />
          </div>
        </details>
      )}

      {filtered.length === 0 ? (
        <EmptyState icon={Search} title="Aucune question ne correspond">
          Modifiez vos filtres ou importez de nouvelles questions.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {filtered.slice(0, limit).map((q) => {
            const subj = getSubject(q.subject);
            const stat = progress.questionStats[q.id];
            const isOpen = open === q.id;
            const isFav = progress.favourites.includes(q.id);
            const isRevealed = revealed.has(q.id);
            return (
              <li key={q.id} className="card overflow-hidden">
                <div className="flex items-center gap-3 p-4">
                  <button type="button" onClick={() => setOpen(isOpen ? null : q.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={isOpen}>
                    <FlkBadge flk={subj.flk} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{q.topic ?? q.question}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {subj.shortName} · {q.id}
                        {stat ? ` · ${stat.correct}/${stat.attempts} juste(s) · ${BOX_LABELS[stat.box] ?? ""}` : " · jamais vue"}
                      </span>
                    </span>
                    <DifficultyBadge difficulty={q.difficulty} />
                    {q.source === "user" && <span className="chip bg-slate-100 text-slate-600">Perso</span>}
                    <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-400 transition", isOpen && "rotate-180")} />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavourite(q.id)}
                    className="rounded p-1 hover:bg-slate-100"
                    aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
                  >
                    <Star className={cn("h-4 w-4", isFav ? "fill-amber-400 text-amber-500" : "text-slate-400")} />
                  </button>
                </div>
                {isOpen && (
                  <div className="space-y-4 border-t border-slate-100 p-5">
                    <p className="font-serif text-[16px] leading-7">{q.scenario}</p>
                    <p className="font-semibold">{q.question}</p>
                    <OptionList question={q} selected={null} revealed={isRevealed} />
                    {isRevealed && <ExplanationPanel question={q} />}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() =>
                          setRevealed((prev) => {
                            const next = new Set(prev);
                            if (next.has(q.id)) next.delete(q.id);
                            else next.add(q.id);
                            return next;
                          })
                        }
                      >
                        {isRevealed ? "Masquer la correction" : "Afficher la correction"}
                      </button>
                      {q.source === "user" && (
                        <button
                          type="button"
                          className="btn-ghost text-danger hover:bg-danger-50 hover:text-danger"
                          onClick={() => {
                            if (window.confirm(`Supprimer la question ${q.id} ?`)) deleteQuestion(q.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" /> Supprimer
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {filtered.length > limit && (
        <div className="mt-4 text-center">
          <button type="button" className="btn-secondary" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
            Afficher plus ({filtered.length - limit} restantes)
          </button>
        </div>
      )}
    </div>
  );
}
