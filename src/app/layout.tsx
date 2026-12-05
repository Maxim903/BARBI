import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { ProgressProvider } from "@/lib/progress-context";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-serif-display", display: "swap" });

export const metadata: Metadata = {
  title: { default: "MySQE Prep — SQE1 FLK1 & FLK2", template: "%s · MySQE Prep" },
  description: "Plateforme personnelle de préparation au SQE1 : QCM Single Best Answer, examens blancs chronométrés, révision espacée et plan d'étude.",
};

export const viewport: Viewport = { themeColor: "#0F172A" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${inter.variable} ${serif.variable}`}>
      <body className="min-h-screen bg-surface">
        <ProgressProvider>
          <AppShell>{children}</AppShell>
        </ProgressProvider>
      </body>
    </html>
  );
}
