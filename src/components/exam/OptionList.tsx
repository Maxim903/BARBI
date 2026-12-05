"use client";

import { CheckCircle2, Strikethrough, XCircle } from "lucide-react";
import type { OptionKey, Question } from "@/types";
import { cn } from "@/lib/utils";

/**
 * Renders the five SBA options. In "reveal" state it shows the correct answer,
 * the candidate's choice and the explanation of every option.
 */
export function OptionList({
  question,
  selected,
  revealed,
  struck = [],
  onSelect,
  onStrike,
}: {
  question: Question;
  selected: OptionKey | null;
  revealed: boolean;
  struck?: OptionKey[];
  onSelect?: (key: OptionKey) => void;
  onStrike?: (key: OptionKey) => void;
}) {
  return (
    <ol className="space-y-2.5" aria-label="Options de réponse">
      {question.options.map((opt) => {
        const isSelected = selected === opt.key;
        const isCorrect = question.correct === opt.key;
        const isStruck = struck.includes(opt.key) && !revealed;
        return (
          <li key={opt.key}>
            <div
              className={cn(
                "group relative rounded-xl border bg-white transition",
                !revealed && !isSelected && "border-slate-200 hover:border-royal/50",
                !revealed && isSelected && "border-royal ring-2 ring-royal/20",
                revealed && isCorrect && "border-success bg-success-50",
                revealed && isSelected && !isCorrect && "border-danger bg-danger-50",
                revealed && !isCorrect && !isSelected && "border-slate-200",
              )}
            >
              <button
                type="button"
                disabled={revealed || !onSelect}
                onClick={() => onSelect?.(opt.key)}
                className="flex w-full items-start gap-3 p-3.5 pr-12 text-left disabled:cursor-default"
                aria-pressed={isSelected}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold",
                    !revealed && isSelected && "border-royal bg-royal text-white",
                    !revealed && !isSelected && "border-slate-300 text-slate-600",
                    revealed && isCorrect && "border-success bg-success text-white",
                    revealed && isSelected && !isCorrect && "border-danger bg-danger text-white",
                    revealed && !isCorrect && !isSelected && "border-slate-200 text-slate-400",
                  )}
                >
                  {opt.key}
                </span>
                <span className={cn("pt-0.5 text-[15px] leading-relaxed", isStruck && "text-slate-400 line-through")}>{opt.text}</span>
              </button>
              {!revealed && onStrike && (
                <button
                  type="button"
                  onClick={() => onStrike(opt.key)}
                  title={isStruck ? "Rétablir l'option" : "Éliminer l'option"}
                  aria-label={isStruck ? `Rétablir l'option ${opt.key}` : `Éliminer l'option ${opt.key}`}
                  className={cn(
                    "absolute right-2 top-2.5 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy",
                    isStruck ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus:opacity-100",
                  )}
                >
                  <Strikethrough className="h-4 w-4" />
                </button>
              )}
              {revealed && opt.explanation && (
                <div className="flex gap-2 border-t border-black/5 px-3.5 py-2.5 text-sm text-slate-700">
                  {isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger/70" />
                  )}
                  <p>{opt.explanation}</p>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ExplanationPanel({ question }: { question: Question }) {
  return (
    <div className="rounded-xl border border-royal/20 bg-royal-50 p-4 text-sm">
      <p className="font-semibold text-royal">Point clé — réponse {question.correct}</p>
      <p className="mt-1 leading-relaxed text-navy">{question.explanation}</p>
      {question.references && question.references.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Références</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-700">
            {question.references.map((r) => (
              <li key={r} className="italic">
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
