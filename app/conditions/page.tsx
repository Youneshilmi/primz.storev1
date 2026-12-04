import { SiteHeader } from "@/components/SiteHeader";

export default function ConditionsPage() {
  return (
    <div className="min-h-screen bg-sky-wash"><SiteHeader /><main className="mx-auto max-w-[1440px] px-5 py-12 md:px-12 md:py-16">
      <span className="primz-pill bg-sunburst">Les règles du jeu</span>
      <h1 className="primz-display mt-7 text-[clamp(3.5rem,8vw,7rem)]">TOUT EST CLAIR.</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <section className="rounded-[26px] border border-black bg-white p-6"><span className="primz-sticker bg-mint-pop">01</span><h2 className="mt-5 text-2xl font-black">Des estimations</h2><p className="mt-3 leading-7">Les gains affichés sont indicatifs et peuvent varier selon les conditions officielles de chaque offre.</p></section>
        <section className="rounded-[26px] border border-black bg-lavender p-6"><span className="primz-sticker bg-sunburst">02</span><h2 className="mt-5 text-2xl font-black">Votre argent</h2><p className="mt-3 leading-7">Les montants récupérables restent votre propriété lorsque l&apos;information est confirmée par l&apos;entreprise.</p></section>
        <section className="rounded-[26px] border border-black bg-mint-pop p-6"><span className="primz-sticker bg-white">03</span><h2 className="mt-5 text-2xl font-black">À savoir</h2><p className="mt-3 leading-7">Certains gains peuvent être imposables. Cette plateforme ne fournit pas de conseil fiscal ou financier.</p></section>
      </div>
    </main></div>
  );
}
