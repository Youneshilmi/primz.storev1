import { SiteHeader } from "@/components/SiteHeader";

export default function MentionsPage() {
  return (
    <div className="min-h-screen bg-sky-wash"><SiteHeader /><main className="mx-auto max-w-[1440px] px-5 py-12 md:px-12 md:py-16">
      <span className="primz-pill bg-lavender">Primz.store / infos</span>
      <h1 className="primz-display mt-7 text-[clamp(3.5rem,8vw,7rem)]">MENTIONS LÉGALES.</h1>
      <div className="mt-8 max-w-4xl rounded-[28px] border border-black bg-white p-7 md:p-9">
        <p className="text-lg leading-8">Informations sur l&apos;identité de l&apos;éditeur, l&apos;hébergeur, la propriété intellectuelle et les coordonnées de contact à compléter avant mise en production.</p>
        <p className="mt-5 rounded-[18px] border border-black bg-sunburst p-4 text-sm font-bold">À compléter avant publication publique.</p>
      </div>
    </main></div>
  );
}
