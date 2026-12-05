import type { Metadata } from "next";
import { PracticeConfigurator } from "@/components/PracticeConfigurator";

export const metadata: Metadata = { title: "S'entraîner" };

export default function PracticePage() {
  return <PracticeConfigurator />;
}
