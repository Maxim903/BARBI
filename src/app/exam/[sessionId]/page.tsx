import type { Metadata } from "next";
import { ExamRoom } from "@/components/exam/ExamRoom";

export const metadata: Metadata = { title: "Salle d'examen" };

export default async function ExamPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  return <ExamRoom sessionId={sessionId} />;
}
