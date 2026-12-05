import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <p className="font-serif text-5xl font-semibold text-navy">404</p>
      <p className="text-slate-600">Cette page n&apos;existe pas.</p>
      <Link href="/" className="btn-primary">
        Retour au tableau de bord
      </Link>
    </div>
  );
}
