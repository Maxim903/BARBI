"use client";

import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCopy, Download, FileUp, Upload } from "lucide-react";
import type { SubjectId } from "@/types";
import { useProgress, type ImportQuestionsResult } from "@/lib/progress-context";
import { SUBJECTS, getSubject } from "@/lib/subjects";
import { IMPORT_TEMPLATE, llmPrompt } from "@/lib/templates";
import { downloadJson } from "@/lib/utils";
import { validateQuestionSet, type ValidationResult } from "@/lib/validation";
import { RepoSaveBox } from "./RepoSaveBox";

export function ImportPanel({ onDone }: { onDone: () => void }) {
  const { addQuestions } = useProgress();
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [imported, setImported] = useState<ImportQuestionsResult | null>(null);
  const [promptSubject, setPromptSubject] = useState<SubjectId>("contract");
  const [promptCount, setPromptCount] = useState(20);
  const [copied, setCopied] = useState(false);

  const analyse = (raw: string) => {
    setImported(null);
    setValidation(null);
    setParseError(null);
    if (!raw.trim()) return;
    try {
      // Tolerate LLM output wrapped in ```json fences.
      const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
      setValidation(validateQuestionSet(JSON.parse(cleaned), "user"));
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "JSON invalide");
    }
  };

  const onFile = async (file: File) => {
    const content = await file.text();
    setText(content);
    analyse(content);
  };

  const confirmImport = () => {
    if (!validation || validation.valid.length === 0) return;
    setImported(addQuestions(validation.valid));
    setValidation(null);
    setText("");
  };

  const subj = getSubject(promptSubject);
  const prompt = llmPrompt(subj.name, subj.id, promptCount);

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        <section className="card p-5">
          <h2 className="font-semibold">Importer un fichier JSON</h2>
          <p className="mt-1 text-sm text-slate-600">
            Format accepté : un tableau de questions, ou un objet <code className="rounded bg-slate-100 px-1">{"{ \"questions\": [...] }"}</code>. Les questions
            portant un <code className="rounded bg-slate-100 px-1">id</code> déjà importé sont mises à jour.
          </p>
          <div
            className="mt-4 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-6 text-center text-sm text-slate-600 hover:border-royal"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) void onFile(f);
            }}
          >
            <FileUp className="h-6 w-6 text-slate-400" />
            Glissez-déposez un fichier .json ici, ou
            <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
              Choisir un fichier
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void onFile(f);
                e.target.value = "";
              }}
            />
          </div>
          <label htmlFor="json-paste" className="label mt-4">
            …ou collez le JSON directement
          </label>
          <textarea
            id="json-paste"
            className="input min-h-48 font-mono text-xs"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='{ "questions": [ ... ] }'
          />
          <div className="mt-3 flex justify-end">
            <button type="button" className="btn-secondary" onClick={() => analyse(text)} disabled={!text.trim()}>
              Analyser
            </button>
          </div>
        </section>

        {parseError && (
          <div className="flex gap-2 rounded-lg bg-danger-50 p-4 text-sm text-danger" role="alert">
            <AlertTriangle className="h-4 w-4 shrink-0" /> JSON invalide : {parseError}
          </div>
        )}

        {validation && (
          <section className="card p-5" aria-live="polite">
            <div className="flex flex-wrap items-center gap-3">
              <span className="chip bg-success-50 text-success">{validation.valid.length} valide(s)</span>
              {validation.errors.length > 0 && <span className="chip bg-danger-50 text-danger">{validation.errors.length} rejetée(s)</span>}
              <button type="button" className="btn-primary ml-auto" onClick={confirmImport} disabled={validation.valid.length === 0}>
                <Upload className="h-4 w-4" /> Importer dans ce navigateur ({validation.valid.length})
              </button>
            </div>
            {validation.valid.length > 0 && (
              <p className="mt-3 text-xs text-slate-500">
                Répartition :{" "}
                {Object.entries(
                  validation.valid.reduce<Record<string, number>>((acc, q) => {
                    acc[q.subject] = (acc[q.subject] ?? 0) + 1;
                    return acc;
                  }, {}),
                )
                  .map(([s, n]) => `${getSubject(s as SubjectId).shortName} (${n})`)
                  .join(", ")}
              </p>
            )}
            {validation.errors.length > 0 && (
              <ul className="mt-4 max-h-64 space-y-2 overflow-y-auto text-xs">
                {validation.errors.map((err) => (
                  <li key={`${err.index}-${err.id ?? ""}`} className="rounded-lg bg-danger-50 p-2 text-danger">
                    <strong>
                      {err.index >= 0 ? `#${err.index + 1}` : "Fichier"}
                      {err.id ? ` (${err.id})` : ""}
                    </strong>{" "}
                    : {err.messages.join(" ")}
                  </li>
                ))}
              </ul>
            )}
            {validation.valid.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="mb-2 text-xs text-slate-500">
                  « Importer dans ce navigateur » garde les questions sur cet appareil uniquement. Pour les rendre permanentes et disponibles partout,
                  enregistrez-les dans le dépôt :
                </p>
                <RepoSaveBox questions={validation.valid} onSaved={() => addQuestions(validation.valid)} />
              </div>
            )}
          </section>
        )}

        {imported && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-success-50 p-4 text-sm text-success" role="status">
            <CheckCircle2 className="h-4 w-4" />
            {imported.added} ajoutée(s), {imported.updated} mise(s) à jour
            {imported.skipped.length > 0 && `, ${imported.skipped.length} ignorée(s) (id réservé à la banque intégrée)`}.
            <button type="button" className="ml-auto font-semibold underline" onClick={onDone}>
              Voir la banque
            </button>
          </div>
        )}
      </div>

      <aside className="space-y-4 lg:col-span-2">
        <section className="card p-5">
          <h2 className="font-semibold">Modèle & schéma</h2>
          <p className="mt-1 text-sm text-slate-600">Téléchargez un modèle prêt à remplir, avec la liste des identifiants de matières autorisés.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={() => downloadJson("sqe-questions-template.json", IMPORT_TEMPLATE)}>
              <Download className="h-4 w-4" /> Modèle JSON
            </button>
            <a className="btn-ghost" href="/schema/question.schema.json" target="_blank" rel="noreferrer">
              JSON Schema
            </a>
          </div>
          <details className="mt-4 text-xs">
            <summary className="cursor-pointer font-semibold text-slate-600">Identifiants de matières</summary>
            <ul className="mt-2 space-y-0.5 font-mono text-slate-600">
              {SUBJECTS.map((s) => (
                <li key={s.id}>
                  {s.id} <span className="font-sans text-slate-400">· {s.flk}</span>
                </li>
              ))}
            </ul>
          </details>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Prompt pour générer des QCM par LLM</h2>
          <p className="mt-1 text-sm text-slate-600">Copiez ce prompt dans Claude ou un autre LLM, puis collez la réponse JSON à gauche.</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <select className="input col-span-2" value={promptSubject} onChange={(e) => setPromptSubject(e.target.value as SubjectId)} aria-label="Matière du prompt">
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortName}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={50}
              className="input"
              value={promptCount}
              onChange={(e) => setPromptCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              aria-label="Nombre de questions"
            />
          </div>
          <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-navy p-3 text-[11px] leading-relaxed text-slate-200">{prompt}</pre>
          <button
            type="button"
            className="btn-secondary mt-3 w-full"
            onClick={async () => {
              await navigator.clipboard.writeText(prompt);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            }}
          >
            <ClipboardCopy className="h-4 w-4" /> {copied ? "Copié !" : "Copier le prompt"}
          </button>
        </section>
      </aside>
    </div>
  );
}
