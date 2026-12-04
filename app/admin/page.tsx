import Link from "next/link";
import catalogue from "@/data/catalogue_campagnes_belgique.json";
import { SiteHeader } from "@/components/SiteHeader";

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-sky-wash"><SiteHeader /><main className="mx-auto max-w-[1440px] px-5 py-12 md:px-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-[.15em]">primz.store / studio</p><h1 className="primz-display mt-3 text-[clamp(3.5rem,7vw,6rem)]">EN COULISSES.</h1></div>
        <button className="primz-button primz-button-dark">＋ Nouvelle campagne</button>
      </div>
      <section className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[["Inscriptions","0","bg-mint-pop"],["Questionnaires","0","bg-lavender"],["Clics","0","bg-sunburst"],["Campagnes payées","0","bg-electric-blue"]].map(([label,value,color]) => <div key={label} className={`rounded-[22px] border border-black p-5 ${color}`}><p className="text-xs font-bold uppercase tracking-wider">{label}</p><p className="primz-display mt-4 text-5xl">{value}</p></div>)}
      </section>
      <section className="mt-6 overflow-hidden rounded-[28px] border border-black bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black bg-lavender px-5 py-5"><div><p className="text-xs font-bold uppercase tracking-widest">Éditorial / vérification</p><h2 className="mt-1 text-xl font-black">Le catalogue à valider</h2></div><span className="primz-pill bg-white">{catalogue.campagnes.length} fiches</span></div>
        {catalogue.campagnes.map((campaign, index) => (
          <div key={campaign.id} className="flex flex-wrap items-center gap-4 border-b border-black px-5 py-4 last:border-0">
            <span className={`grid h-10 w-10 place-items-center rounded-full border border-black ${index % 2 ? "bg-sunburst" : "bg-mint-pop"}`}>{String(index + 1).padStart(2, "0")}</span>
            <div className="min-w-52 flex-1"><p className="font-bold">{campaign.nom}</p><p className="mt-1 text-xs">Fiabilité {campaign.fiabilite_donnees} · {campaign.categorie.replaceAll("_", " ")}</p></div>
            <span className="primz-pill bg-soft-mist">{campaign.statut_publication}</span>
            <Link href={`/campagnes/${campaign.slug}`} className="primz-button primz-button-light">Prévisualiser</Link>
          </div>
        ))}
      </section>
    </main></div>
  );
}
