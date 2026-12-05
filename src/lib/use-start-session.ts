"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { SessionMode } from "@/types";
import { useProgress } from "./progress-context";
import { SECONDS_PER_QUESTION } from "./subjects";

export function useStartSession() {
  const router = useRouter();
  const { createSession } = useProgress();
  return useCallback(
    (mode: SessionMode, questionIds: string[], title: string) => {
      if (questionIds.length === 0) return;
      const id = createSession({
        mode,
        title,
        questionIds,
        timeLimitSec: mode === "mock" ? questionIds.length * SECONDS_PER_QUESTION : undefined,
      });
      router.push(`/exam/${id}`);
    },
    [createSession, router],
  );
}
