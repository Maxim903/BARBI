"use client";

import { useState } from "react";
import { Database, FileJson, PlusCircle } from "lucide-react";
import { useProgress } from "@/lib/progress-context";
import { cn } from "@/lib/utils";
import { Loading, PageHeader } from "../ui";
import { AddQuestionForm } from "./AddQuestionForm";
import { BankExplorer } from "./BankExplorer";
import { ImportPanel } from "./ImportPanel";

const TABS = [
  { id: "explore", label: "Explorer", icon: Database },
  { id: "add", label: "Ajouter une question", icon: PlusCircle },
  { id: "import", label: "Importer (JSON)", icon: FileJson },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function QuestionBank() {
  const { hydrated, bank, progress } = useProgress();
  const [tab, setTab] = useState<TabId>("explore");
  if (!hydrated) return <Loading />;

  return (
    <div>
      <PageHeader
        title="Banque de QCM"
        subtitle={`${bank.length} questions disponibles, dont ${progress.customQuestions.length} ajoutée(s) par vous. Enrichissez la banque manuellement ou importez des centaines de questions générées par LLM en un clic.`}
      />
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition",
              tab === id ? "border-royal text-royal" : "border-transparent text-slate-600 hover:text-navy",
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      {tab === "explore" && <BankExplorer />}
      {tab === "add" && <AddQuestionForm onDone={() => setTab("explore")} />}
      {tab === "import" && <ImportPanel onDone={() => setTab("explore")} />}
    </div>
  );
}
