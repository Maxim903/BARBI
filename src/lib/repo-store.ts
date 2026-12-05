/**
 * Server-only persistence of questions into data/questions/imported/<subject>.json.
 *
 * - GitHub mode (GITHUB_TOKEN + GITHUB_REPO + ADMIN_SECRET): one commit through the
 *   Git Data API, which triggers a Vercel redeploy. Works on Vercel's read-only FS.
 * - Local mode (`npm run dev` without a token): writes the files to disk.
 */
import { timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Question, SubjectId } from "@/types";
import type { RepoSaveResult, RepoStoreInfo } from "./repo-store-types";

export const IMPORTED_DIR = "data/questions/imported";

export function importedPath(subject: SubjectId): string {
  return `${IMPORTED_DIR}/${subject}.json`;
}

export function storeInfo(): RepoStoreInfo {
  const { GITHUB_TOKEN, GITHUB_REPO, ADMIN_SECRET } = process.env;
  const branch = process.env.GITHUB_BRANCH || "main";
  if (GITHUB_TOKEN && GITHUB_REPO) {
    if (!ADMIN_SECRET) {
      return { mode: "disabled", reason: "ADMIN_SECRET n'est pas défini : l'enregistrement sur GitHub reste désactivé pour que personne d'autre ne puisse écrire dans le dépôt." };
    }
    return { mode: "github", repo: GITHUB_REPO, branch };
  }
  if (process.env.NODE_ENV === "development") return { mode: "local" };
  return {
    mode: "disabled",
    reason: "Configurez GITHUB_TOKEN, GITHUB_REPO et ADMIN_SECRET dans les variables d'environnement Vercel pour activer l'enregistrement dans le dépôt.",
  };
}

export function checkSecret(provided: unknown): boolean {
  const expected = process.env.ADMIN_SECRET;
  if (!expected || typeof provided !== "string") return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Drop runtime-only fields so the files stay clean. */
function serialise(list: Question[]): string {
  const clean = list.map((q) => {
    const copy: Partial<Question> = { ...q };
    delete copy.source;
    return copy;
  });
  return `${JSON.stringify(clean, null, 2)}\n`;
}

function parseExisting(text: string | null): Question[] {
  if (!text) return [];
  try {
    const data: unknown = JSON.parse(text);
    return Array.isArray(data) ? (data as Question[]) : [];
  } catch {
    return [];
  }
}

interface Plan {
  files: { path: string; content: string }[];
  added: number;
  updated: number;
}

/** Merge incoming questions (grouped by subject) into the current file contents. */
async function plan(incoming: Question[], read: (p: string) => Promise<string | null>): Promise<Plan> {
  const bySubject = new Map<SubjectId, Question[]>();
  for (const q of incoming) bySubject.set(q.subject, [...(bySubject.get(q.subject) ?? []), q]);

  const result: Plan = { files: [], added: 0, updated: 0 };
  for (const [subject, questions] of bySubject) {
    const p = importedPath(subject);
    const existing = parseExisting(await read(p));
    const index = new Map(existing.map((q, i) => [q.id, i] as const));
    const merged = [...existing];
    for (const q of questions) {
      const i = index.get(q.id);
      if (i === undefined) {
        index.set(q.id, merged.length);
        merged.push(q);
        result.added += 1;
      } else {
        merged[i] = q;
        result.updated += 1;
      }
    }
    result.files.push({ path: p, content: serialise(merged) });
  }
  return result;
}

// ── Local disk ──────────────────────────────────────────────
async function saveLocal(incoming: Question[]): Promise<Omit<RepoSaveResult, "skipped">> {
  const root = process.cwd();
  const read = async (p: string) => {
    try {
      return await readFile(path.join(root, p), "utf8");
    } catch {
      return null;
    }
  };
  const p = await plan(incoming, read);
  await mkdir(path.join(root, IMPORTED_DIR), { recursive: true });
  for (const f of p.files) await writeFile(path.join(root, f.path), f.content, "utf8");
  return { ok: true, mode: "local", added: p.added, updated: p.updated, files: p.files.map((f) => f.path) };
}

// ── GitHub ──────────────────────────────────────────────────
class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function gh<T>(repo: string, route: string, init: RequestInit & { raw?: boolean } = {}): Promise<T> {
  const base = process.env.GITHUB_API_URL || "https://api.github.com";
  const res = await fetch(`${base}/repos/${repo}${route}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: init.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "mysqe-prep",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) {
    let detail = "";
    try {
      detail = ((await res.json()) as { message?: string }).message ?? "";
    } catch {
      /* ignore */
    }
    throw new GitHubError(`GitHub ${res.status} sur ${route}${detail ? ` : ${detail}` : ""}`, res.status);
  }
  return (init.raw ? await res.text() : await res.json()) as T;
}

async function commitToGitHub(incoming: Question[], repo: string, branch: string): Promise<Omit<RepoSaveResult, "skipped">> {
  const ref = await gh<{ object: { sha: string } }>(repo, `/git/ref/heads/${encodeURIComponent(branch)}`);
  const head = ref.object.sha;
  const commit = await gh<{ tree: { sha: string } }>(repo, `/git/commits/${head}`);

  const read = async (p: string) => {
    try {
      return await gh<string>(repo, `/contents/${p}?ref=${head}`, { raw: true });
    } catch (err) {
      if (err instanceof GitHubError && err.status === 404) return null;
      throw err;
    }
  };
  const p = await plan(incoming, read);

  const tree = await gh<{ sha: string }>(repo, "/git/trees", {
    method: "POST",
    body: JSON.stringify({
      base_tree: commit.tree.sha,
      tree: p.files.map((f) => ({ path: f.path, mode: "100644", type: "blob", content: f.content })),
    }),
  });
  const total = p.added + p.updated;
  const created = await gh<{ sha: string }>(repo, "/git/commits", {
    method: "POST",
    body: JSON.stringify({
      message: `data: save ${total} SQE1 question(s) from MySQE Prep\n\n${p.added} added, ${p.updated} updated.\nFiles: ${p.files.map((f) => f.path).join(", ")}`,
      tree: tree.sha,
      parents: [head],
    }),
  });
  await gh(repo, `/git/refs/heads/${encodeURIComponent(branch)}`, { method: "PATCH", body: JSON.stringify({ sha: created.sha, force: false }) });

  return {
    ok: true,
    mode: "github",
    added: p.added,
    updated: p.updated,
    files: p.files.map((f) => f.path),
    commitUrl: `https://github.com/${repo}/commit/${created.sha}`,
  };
}

export async function saveQuestions(incoming: Question[]): Promise<Omit<RepoSaveResult, "skipped">> {
  const info = storeInfo();
  if (info.mode === "local") return saveLocal(incoming);
  if (info.mode === "github" && info.repo && info.branch) {
    try {
      return await commitToGitHub(incoming, info.repo, info.branch);
    } catch (err) {
      // The branch moved between read and write (422): retry once on the new head.
      if (err instanceof GitHubError && err.status === 422) return commitToGitHub(incoming, info.repo, info.branch);
      throw err;
    }
  }
  throw new Error(info.reason ?? "Enregistrement dans le dépôt indisponible.");
}
