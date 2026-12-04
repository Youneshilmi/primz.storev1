import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-sky-wash"><SiteHeader /><main className="mx-auto flex min-h-[65vh] max-w-[1440px] flex-col items-center justify-center px-5 py-16 text-center">
      <span className="primz-sticker rotate-[-9deg] bg-ember text-3xl">?</span>
      <p className="mt-7 text-xs font-bold uppercase tracking-[.15em]">404 / sortie de piste</p>
      <h1 className="primz-display mt-4 text-[clamp(5rem,15vw,12rem)]">OUPS.</h1>
      <p className="mt-5 max-w-lg text-lg">Cette page n&apos;est pas dans le plan. Retournons trouver les bons plans.</p>
      <Link href="/" className="primz-button primz-button-dark mt-7">Retour à primz.store ↗</Link>
    </main></div>
  );
}
