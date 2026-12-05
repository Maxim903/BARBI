/** Shared between the /api/questions/save route and the client. */
export type RepoStoreMode = "github" | "local" | "disabled";

export interface RepoStoreInfo {
  mode: RepoStoreMode;
  /** owner/name, in GitHub mode. */
  repo?: string;
  branch?: string;
  /** Why saving is unavailable (disabled mode). */
  reason?: string;
}

export interface RepoSaveResult {
  ok: boolean;
  mode: RepoStoreMode;
  added: number;
  updated: number;
  /** Ids reserved by the curated bank, not written. */
  skipped: string[];
  /** Files written, relative to the repo root. */
  files: string[];
  commitUrl?: string;
  error?: string;
}
