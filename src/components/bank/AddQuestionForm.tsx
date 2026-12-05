"use client";

import { useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { OPTION_KEYS, type Difficulty, type OptionKey, type SubjectId } from "@/types";
import { useProgress } from "@/lib/progress-context";
import { SUBJECTS, subjectsByFlk } from "@/lib/subjects";
import { cn, uid } from "@/lib/utils";
import { validateQuestion } from "@/lib/validation";

interface FormState {
  subject: SubjectId;
  topic: string;
  difficulty: Difficulty;
  scenario: string;
  question: string;
  options: Record<OptionKey, { text: string; explanation: string }>;
  correct: OptionKey;
  explanation: string;
  references: string;
}

const emptyOptions = () =>
  Object.fromEntries(OPTION_KEYS.map((k) => [k, { text: "", explanation: "" }])) as FormState["options"];

const initial = (): FormState => ({
  subject: "contract",
  topic: "",
  difficulty: "medium",
  scenario: "",
  question: "Which of the following best describes…?",
  options: emptyOptions(),
  correct: "A",
  explanation: "",
  references: "",
});

export function AddQuestionForm({ onDone }: { onDone: () => void }) {
  const { addQuestions } = useProgress();
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState<string | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setOpt = (k: OptionKey, field: "text" | "explanation", value: string) =>
    setForm((f) => ({ ...f, options: { ...f.options, [k]: { ...f.options[k], [field]: value } } }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = {
      id: `user-${form.subject}-${uid()}`,
      subject: form.subject,
      topic: form.topic,
      difficulty: form.difficulty,
      scenario: form.scenario,
      question: form.question,
      options: OPTION_KEYS.map((k) => ({ key: k, ...form.options[k] })),
      correct: form.correct,
      explanation: form.explanation,
      references: form.references
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean),
    };
    const result = validateQuestion(raw, "user");
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    addQuestions([result.question]);
    setErrors([]);
    setSaved(result.question.id);
    setForm((f) => ({ ...initial(), subject: f.subject, difficulty: f.difficulty }));
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {saved && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-success-50 p-3 text-sm text-success" role="status">
          <CheckCircle2 className="h-4 w-4" /> Question <code className="font-mono">{saved}</code> ajoutée à la banque.
          <button type="button" className="ml-auto font-semibold underline" onClick={onDone}>
            Voir la banque
          </button>
        </div>
      )}

      <section className="card grid gap-4 p-5 md:grid-cols-3">
        <div>
          <label htmlFor="f-subject" className="label">
            Matière
          </label>
          <select id="f-subject" className="input" value={form.subject} onChange={(e) => set("subject", e.target.value as SubjectId)}>
            {(["FLK1", "FLK2"] as const).map((flk) => (
              <optgroup key={flk} label={flk}>
                {subjectsByFlk(flk).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-topic" className="label">
            Thème (optionnel)
          </label>
          <input id="f-topic" className="input" value={form.topic} onChange={(e) => set("topic", e.target.value)} placeholder="ex. Misrepresentation" />
        </div>
        <div>
          <label htmlFor="f-diff" className="label">
            Difficulté
          </label>
          <select id="f-diff" className="input" value={form.difficulty} onChange={(e) => set("difficulty", e.target.value as Difficulty)}>
            <option value="easy">Facile</option>
            <option value="medium">Moyen</option>
            <option value="hard">Difficile</option>
          </select>
        </div>
        <div className="md:col-span-3">
          <label htmlFor="f-scenario" className="label">
            Scénario factuel (anglais juridique britannique)
          </label>
          <textarea id="f-scenario" className="input min-h-32 font-serif" value={form.scenario} onChange={(e) => set("scenario", e.target.value)} required />
        </div>
        <div className="md:col-span-3">
          <label htmlFor="f-question" className="label">
            Question (Single Best Answer)
          </label>
          <input id="f-question" className="input" value={form.question} onChange={(e) => set("question", e.target.value)} required />
        </div>
      </section>

      <section className="card p-5">
        <h3 className="label">Options — cochez la bonne réponse</h3>
        <div className="space-y-4">
          {OPTION_KEYS.map((k) => (
            <div key={k} className={cn("rounded-lg border p-3", form.correct === k ? "border-success bg-success-50/50" : "border-slate-200")}>
              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input type="radio" name="correct" checked={form.correct === k} onChange={() => set("correct", k)} className="accent-emerald-600" />
                  {k}
                </label>
                <input className="input" placeholder={`Texte de l'option ${k}`} value={form.options[k].text} onChange={(e) => setOpt(k, "text", e.target.value)} required />
              </div>
              <textarea
                className="input mt-2 min-h-14 text-xs"
                placeholder={form.correct === k ? "Pourquoi cette réponse est juste (règle, statute, case law)" : "Pourquoi cette option est fausse"}
                value={form.options[k].explanation}
                onChange={(e) => setOpt(k, "explanation", e.target.value)}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="card grid gap-4 p-5 md:grid-cols-2">
        <div>
          <label htmlFor="f-expl" className="label">
            Explication générale / point clé
          </label>
          <textarea id="f-expl" className="input min-h-28" value={form.explanation} onChange={(e) => set("explanation", e.target.value)} required />
        </div>
        <div>
          <label htmlFor="f-refs" className="label">
            Références (une par ligne)
          </label>
          <textarea
            id="f-refs"
            className="input min-h-28 font-mono text-xs"
            value={form.references}
            onChange={(e) => set("references", e.target.value)}
            placeholder={"Misrepresentation Act 1967, s 2(1)\nRoyscot Trust Ltd v Rogerson [1991] 2 QB 297"}
          />
        </div>
      </section>

      {errors.length > 0 && (
        <ul className="list-disc space-y-1 rounded-lg bg-danger-50 p-4 pl-8 text-sm text-danger" role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={() => setForm(initial())}>
          Réinitialiser
        </button>
        <button type="submit" className="btn-primary">
          <Save className="h-4 w-4" /> Enregistrer la question
        </button>
      </div>
      <p className="text-right text-xs text-slate-400">{SUBJECTS.length} matières du référentiel SRA disponibles.</p>
    </form>
  );
}
