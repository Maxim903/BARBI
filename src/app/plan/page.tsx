import type { Metadata } from "next";
import { StudyPlanner } from "@/components/StudyPlanner";

export const metadata: Metadata = { title: "Plan d'étude" };

export default function PlanPage() {
  return <StudyPlanner />;
}
