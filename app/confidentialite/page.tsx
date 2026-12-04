import { SiteHeader } from "@/components/SiteHeader";

export default function ConfidentialitePage() {
  return (
    <div className="min-h-screen bg-sky-wash"><SiteHeader /><main className="mx-auto max-w-[1440px] px-5 py-12 md:px-12 md:py-16">
      <span className="primz-pill bg-mint-pop">Les coulisses / vos données</span>
      <h1 className="primz-display mt-7 text-[clamp(3.5rem,8vw,7rem)]">VOTRE VIE PRIVÉE.</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="rounded-[26px] border border-black bg-white p-6 md:p-8"><h2 className="text-2xl font-black">Ce que nous collectons</h2><p className="mt-3 leading-7">Pendant l&apos;aperçu sans compte, vos réponses restent dans le stockage local de votre navigateur pour vous permettre de reprendre pendant 24 heures. Après expiration, elles ne sont plus rechargées et sont supprimées lors de votre prochaine visite. Elles ne sont pas envoyées à Supabase avant la création ou la connexion à un compte.</p></section>
        <section className="rounded-[26px] border border-black bg-lavender p-6 md:p-8"><h2 className="text-2xl font-black">Pourquoi nous les utilisons</h2><p className="mt-3 leading-7">Votre accord est demandé avant le calcul. Si vous le refusez, aucun aperçu n&apos;est calculé et vos réponses ne sont pas enregistrées. Après connexion, vos réponses sont sauvegardées pour calculer les offres et reprendre le questionnaire. Vous pouvez demander l&apos;export ou la suppression de vos données depuis votre profil.</p></section>
        <section className="rounded-[26px] border border-black bg-sunburst p-6 md:p-8 md:col-span-2"><h2 className="text-2xl font-black">Vos choix restent les vôtres</h2><p className="mt-3 leading-7">Les données applicatives sont hébergées dans Supabase et Firebase gère uniquement l&apos;identité. Aucun traceur publicitaire non essentiel n&apos;est chargé sans votre consentement.</p></section>
      </div>
    </main></div>
  );
}
