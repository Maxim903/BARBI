"use client";

import { useCallback, useEffect, useState } from "react";
import type { Question } from "@/types";
import type { RepoSaveResult, RepoStoreInfo } from "./repo-store-types";

const SECRET_KEY = "mysqe-prep:admin-secret";
/** Vercel rejects request bodies above 4.5 MB. */
const MAX_BODY_BYTES = 4_000_000;

export function useRepoStore() {
  const [info, setInfo] = useState<RepoStoreInfo | null>(null);
  const [secret, setSecretState] = useState("");

  useEffect(() => {
    setSecretState(window.localStorage.getItem(SECRET_KEY) ?? "");
    let cancelled = false;
    fetch("/api/questions/save", { cache: "no-store" })
      .then((r) => r.json() as Promise<RepoStoreInfo>)
      .then((data) => !cancelled && setInfo(data))
      .catch(() => !cancelled && setInfo({ mode: "disabled", reason: "API d'enregistrement injoignable." }));
    return () => {
      cancelled = true;
    };
  }, []);

  const setSecret = useCallback((value: string, remember: boolean) => {
    setSecretState(value);
    if (remember) window.localStorage.setItem(SECRET_KEY, value);
    else window.localStorage.removeItem(SECRET_KEY);
  }, []);

  const save = useCallback(
    async (questions: Question[]): Promise<RepoSaveResult> => {
      const body = JSON.stringify({ questions, secret });
      const empty = { added: 0, updated: 0, skipped: [], files: [] };
      if (new Blob([body]).size > MAX_BODY_BYTES) {
        return { ok: false, mode: info?.mode ?? "disabled", ...empty, error: "Fichier trop volumineux (> 4 Mo) : importez-le en plusieurs parties." };
      }
      try {
        const res = await fetch("/api/questions/save", { method: "POST", headers: { "Content-Type": "application/json" }, body });
        return (await res.json()) as RepoSaveResult;
      } catch {
        return { ok: false, mode: info?.mode ?? "disabled", ...empty, error: "Requête impossible : vérifiez votre connexion." };
      }
    },
    [secret, info],
  );

  return { info, secret, setSecret, save };
}
