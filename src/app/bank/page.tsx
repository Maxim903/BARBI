import type { Metadata } from "next";
import { QuestionBank } from "@/components/bank/QuestionBank";

export const metadata: Metadata = { title: "Banque de QCM" };

export default function BankPage() {
  return <QuestionBank />;
}
