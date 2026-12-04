import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import catalogue from "@/data/catalogue_campagnes_belgique.json";
import { CampaignLogo } from "@/components/CampaignLogo";
import { InstantPayoutBadge } from "@/components/InstantPayoutBadge";
import type { Campaign } from "@/lib/types";
import { SiteHeader } from "@/components/SiteHeader";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";
import { formatActiveDuration, formatEuroAmount, formatPayoutDelay } from "@/lib/campaign-metrics";
import { getPublishedCampaigns } from "@/lib/published-campaigns";

export const instant = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const campaign = getPublishedCampaigns(catalogue.campagnes as Campaign[]).find((item) => item.slug === slug);
  return {
    title: campaign ? `${campaign.entreprise} — primz.store` : "Offre introuvable — primz.store",
    description: campaign?.accroche ?? "Découvrez les campagnes de parrainage sur primz.store.",
  };
}

export function generateStaticParams() {
  return getPublishedCampaigns(catalogue.campagnes as Campaign[]).map((campaign) => ({ slug: campaign.slug }));
}

export default async function CampaignPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const campaign = getPublishedCampaigns(catalogue.campagnes as Campaign[]).find((item) => item.slug === slug);
  if (!campaign) notFound();

  const sessionCookie = (await cookies()).get("__session")?.value;
  let emailVerified = false;
  if (sessionCookie) {
    try {
      const session = await getFirebaseAdminAuth().verifySessionCookie(sessionCookie, true);
      emailVerified = session.email_verified === true;
    } catch {
      emailVerified = false;
    }
  }
  if (!emailVerified) {
    redirect(`/connexion?next=${encodeURIComponent(`/campagnes/${slug}`)}`);
  }

  return (
    <div className="min-h-screen bg-sky-wash">
      <SiteHeader />
      <main className="mx-auto max-w-[1280px] px-5 py-8 md:px-8 md:py-12">
        <Link href="/campagnes" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-muted)] transition-colors hover:text-carbon">
          <span aria-hidden="true">←</span> Retour au catalogue
        </Link>
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <article>
            <div className="rounded-3xl border border-[var(--color-border)] bg-white p-6 sm:p-8 lg:p-10">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-sky-wash px-3 py-1.5 text-xs font-semibold text-[var(--color-muted)]">
                  {campaign.categorie.replaceAll("_", " ")}
                </span>
                {campaign.payout_badge === "Instantanée" && <InstantPayoutBadge />}
              </div>
              <div className="mt-5 flex items-center gap-4">
                <CampaignLogo company={campaign.entreprise} logoUrl={campaign.logo_url} size={56} />
                <h1 className="text-4xl font-semibold tracking-[-0.05em] text-carbon sm:text-5xl">{campaign.entreprise}</h1>
              </div>
              <p className="mt-4 max-w-3xl text-base leading-7 text-[var(--color-muted)]">{campaign.description}</p>
              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-mint-pop p-4 sm:p-5">
                  <p className="text-xs font-semibold text-[var(--color-muted)]">
                    {campaign.gain_net_eur !== null ? "Gain net estimé" : "Gain communiqué"}
                  </p>
                  {campaign.gain_net_eur !== null ? (
                    <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-voltage-violet">+{formatEuroAmount(campaign.gain_net_eur)} €</p>
                  ) : (
                    <p className="mt-2 text-lg font-semibold leading-6 text-carbon">{campaign.gain_indicatif ?? "À confirmer"}</p>
                  )}
                </div>
                <div className="rounded-2xl bg-sky-wash p-4 sm:p-5">
                  <p className="text-xs font-semibold text-[var(--color-muted)]">Temps d’action estimé</p>
                  <p className="mt-2 text-xl font-semibold text-carbon">{formatActiveDuration(campaign.duree_active_minutes)}</p>
                </div>
                <div className="rounded-2xl bg-sky-wash p-4 sm:p-5">
                  <p className="text-xs font-semibold text-[var(--color-muted)]">Délai de versement</p>
                  <p className="mt-2 text-xl font-semibold text-carbon">
                    {formatPayoutDelay(campaign.delai_estime_jours_min, campaign.delai_estime_jours_max)}
                  </p>
                </div>
              </div>
              {campaign.categorie === "crypto" && (
                <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                  Les cryptomonnaies présentent un risque de perte en capital. N&apos;investissez que ce que vous pouvez vous permettre de perdre.
                </div>
              )}
            </div>
            <section className="mt-5 rounded-3xl border border-[var(--color-border)] bg-white p-6 sm:p-8 lg:p-10">
              <p className="text-sm font-semibold text-voltage-violet">Le parcours</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-carbon">Étapes à suivre</h2>
              <div className="mt-6">
                {campaign.etapes.map((step, index) => (
                  <div key={step.titre} className="flex gap-4 border-t border-[var(--color-border)] py-5 first:border-t-0 first:pt-0">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-wash text-sm font-semibold text-voltage-violet">{String(index + 1).padStart(2, "0")}</span>
                    <div className="flex-1">
                      <h3 className="text-base font-semibold text-carbon">{step.titre}</h3>
                      <p className="mt-1 text-sm leading-6 text-[var(--color-muted)]">{step.description}</p>
                      {step.astuce && <p className="mt-3 rounded-xl bg-mint-pop px-4 py-3 text-sm leading-6 text-carbon"><b>Astuce :</b> {step.astuce}</p>}
                      {step.avertissement && <p className="mt-3 rounded-xl bg-ember px-4 py-3 text-sm leading-6 text-carbon"><b>À garder en tête :</b> {step.avertissement}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </article>

          <aside className="h-fit rounded-3xl border border-[var(--color-border)] bg-white p-5 sm:p-6 lg:sticky lg:top-24">
            <p className="text-sm font-semibold text-carbon">Avant de commencer</p>
            <p className="mt-1 text-sm leading-6 text-[var(--color-muted)]">Vérifiez votre budget et les conditions du partenaire.</p>
            <dl className="mt-5 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] text-sm">
              <div className="flex justify-between gap-4 py-3"><dt className="text-[var(--color-muted)]">Mise de départ</dt><dd className="text-right font-semibold text-carbon">{campaign.mise_de_depart_eur === null ? "À confirmer" : `${formatEuroAmount(campaign.mise_de_depart_eur)} €`}</dd></div>
              <div className="flex justify-between gap-4 py-3"><dt className="text-[var(--color-muted)]">Dépenses requises</dt><dd className="text-right font-semibold text-carbon">{formatEuroAmount(campaign.depenses_requises_eur)} €</dd></div>
              <div className="flex justify-between gap-4 py-3"><dt className="text-[var(--color-muted)]">Mise récupérable</dt><dd className="text-right font-semibold text-carbon">{campaign.mise_recuperable === "totalement" ? "Oui" : campaign.mise_recuperable === "partiellement" ? "En partie" : "À confirmer"}</dd></div>
              {campaign.seuil_retrait_eur !== null && campaign.seuil_retrait_eur !== undefined && (
                <div className="flex justify-between gap-4 py-3"><dt className="text-[var(--color-muted)]">Seuil de retrait</dt><dd className="text-right font-semibold text-carbon">{formatEuroAmount(campaign.seuil_retrait_eur)} € minimum</dd></div>
              )}
              <div className="flex justify-between gap-4 py-3"><dt className="text-[var(--color-muted)]">Étapes</dt><dd className="text-right font-semibold text-carbon">{campaign.etapes.length}</dd></div>
            </dl>
            {campaign.lien_affiliation ? (
              <form action={`/go/${campaign.slug}`} method="post">
                <button type="submit" className="primz-button primz-button-dark mt-5 w-full">
                  Continuer chez le partenaire <span className="ml-2" aria-hidden="true">→</span>
                </button>
              </form>
            ) : campaign.code_parrainage ? (
              <div className="mt-5 rounded-xl bg-sky-wash p-4">
                <p className="text-xs font-semibold text-[var(--color-muted)]">Code à utiliser chez le partenaire</p>
                <code className="mt-2 block break-all text-lg font-semibold text-carbon">{campaign.code_parrainage}</code>
              </div>
            ) : (
              <button disabled className="primz-button primz-button-dark mt-5 w-full">
                Lien partenaire à configurer
              </button>
            )}
            <p className="mt-4 text-xs leading-5 text-[var(--color-muted)]">primz.store peut percevoir une rémunération via des liens de parrainage ou d&apos;affiliation. Offre indicative, soumise aux conditions de la marque.</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
