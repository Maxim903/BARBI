import { NextResponse } from "next/server";
import { checkSecret, saveQuestions, storeInfo } from "@/lib/repo-store";
import type { RepoSaveResult } from "@/lib/repo-store-types";
import { CURATED_IDS } from "@/lib/seed-questions";
import { validateQuestionSet } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_QUESTIONS = 2000;

/** Tells the client which save mode is available (never exposes secrets). */
export function GET() {
  return NextResponse.json(storeInfo());
}

export async function POST(request: Request) {
  const info = storeInfo();
  const fail = (status: number, error: string) =>
    NextResponse.json<RepoSaveResult>({ ok: false, mode: info.mode, added: 0, updated: 0, skipped: [], files: [], error }, { status });

  if (info.mode === "disabled") return fail(501, info.reason ?? "Enregistrement indisponible.");

  let body: { questions?: unknown; secret?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return fail(400, "Corps de requête JSON invalide.");
  }

  if (info.mode === "github" && !checkSecret(body.secret)) return fail(401, "Mot de passe administrateur incorrect.");

  const { valid, errors } = validateQuestionSet(body.questions, "user");
  if (valid.length === 0) return fail(400, errors[0]?.messages.join(" ") ?? "Aucune question valide.");
  if (valid.length > MAX_QUESTIONS) return fail(413, `Maximum ${MAX_QUESTIONS} questions par enregistrement : découpez le fichier.`);

  const skipped = valid.filter((q) => CURATED_IDS.has(q.id)).map((q) => q.id);
  const toSave = valid.filter((q) => !CURATED_IDS.has(q.id));
  if (toSave.length === 0) return fail(409, "Tous les identifiants sont réservés à la banque intégrée : renommez les `id`.");

  try {
    const result = await saveQuestions(toSave);
    return NextResponse.json<RepoSaveResult>({ ...result, skipped });
  } catch (err) {
    console.error("[MySQE] save to repository failed", err);
    return fail(502, err instanceof Error ? err.message : "Échec de l'enregistrement.");
  }
}
