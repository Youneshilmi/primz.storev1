import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { CampaignLogo } from "@/components/CampaignLogo";
import { InstantPayoutBadge } from "@/components/InstantPayoutBadge";
import { SiteHeader } from "@/components/SiteHeader";
import catalogue from "@/data/catalogue_campagnes_belgique.json";
import { formatActiveDuration, formatEuroAmount, formatPayoutDelay } from "@/lib/campaign-metrics";
import type { Campaign } from "@/lib/types";

export default function Home() {
  const exampleCampaign = (catalogue.campagnes as Campaign[]).find(
    (campaign) => campaign.statut_publication === "publiee" && campaign.gain_net_eur !== null,
  );
  const exampleBudget = exampleCampaign
    ? (exampleCampaign.mise_de_depart_eur ?? 0) + exampleCampaign.depenses_requises_eur
    : null;

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main>
        <section className="bg-sky-wash">
          <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-5 py-16 md:grid-cols-[1.05fr_.95fr] md:px-8 md:py-24">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--color-muted)]">
                <span className="h-2 w-2 rounded-full bg-voltage-violet" aria-hidden="true" />
                Offres de parrainage en Belgique
              </span>
              <h1 className="mt-7 max-w-2xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] text-carbon sm:text-6xl lg:text-7xl">
                Des primes utiles.<br />
                <span className="text-voltage-violet">Un temps bien investi.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-[var(--color-muted)]">
                Comparez les gains nets, le temps nécessaire et les conditions avant de vous lancer. Votre plan s’adapte à votre situation.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/questionnaire" className="primz-button primz-button-dark">
                  Estimer mon potentiel <span className="ml-2" aria-hidden="true">→</span>
                </Link>
                <Link href="/campagnes" className="primz-button primz-button-light">
                  Voir les offres
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--color-muted)]">
                <span>Gratuit</span>
                <span aria-hidden="true">·</span>
                <span>Sans engagement</span>
                <span aria-hidden="true">·</span>
                <span>Conditions affichées</span>
              </div>
            </div>

            <div className="mx-auto w-full min-w-0 max-w-[500px]">
              <article className="w-full min-w-0 rounded-3xl border border-[var(--color-border)] bg-white p-6 shadow-[0_20px_60px_rgba(23,36,30,0.08)] sm:p-8">
                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    {exampleCampaign && (
                      <CampaignLogo company={exampleCampaign.entreprise} logoUrl={exampleCampaign.logo_url} />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--color-muted)]">Exemple d’offre publiée</p>
                      <h2 className="mt-1 break-words text-xl font-semibold tracking-tight text-carbon">
                        {exampleCampaign?.entreprise ?? "Une offre Primz"}
                      </h2>
                    </div>
                  </div>
                  {exampleCampaign?.payout_badge === "Instantanée" && <InstantPayoutBadge />}
                </div>

                <div className="mt-8 rounded-2xl bg-sky-wash p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-[var(--color-muted)]">Gain net estimé</p>
                    <span className="rounded-full bg-mint-pop px-3 py-1.5 text-xs font-semibold text-voltage-violet">
                      Indicatif
                    </span>
                  </div>
                  <p className="mt-2 text-6xl font-semibold leading-none tracking-[-0.06em] text-voltage-violet sm:text-7xl">
                    {exampleCampaign?.gain_net_eur === null || !exampleCampaign
                      ? "À confirmer"
                      : `+${formatEuroAmount(exampleCampaign.gain_net_eur)} €`}
                  </p>
                  <p className="mt-3 text-xs leading-5 text-[var(--color-muted)]">
                    Estimation selon les conditions connues de cette campagne.
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-[var(--color-border)] p-4">
                    <p className="text-xs font-medium text-[var(--color-muted)]">Temps d’action</p>
                    <p className="mt-1 text-lg font-semibold text-carbon">
                      {formatActiveDuration(exampleCampaign?.duree_active_minutes)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[var(--color-border)] p-4">
                    <p className="text-xs font-medium text-[var(--color-muted)]">Versement estimé</p>
                    <p className="mt-1 text-lg font-semibold text-carbon">
                      {exampleCampaign
                        ? formatPayoutDelay(exampleCampaign.delai_estime_jours_min, exampleCampaign.delai_estime_jours_max)
                        : "À confirmer"}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-[var(--color-muted)]">
                  {exampleBudget === null ? "Budget à confirmer" : `${formatEuroAmount(exampleBudget)} € à mobiliser`} · Les conditions du partenaire s’appliquent.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-5 py-16 md:px-8 md:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-voltage-violet">Simple, transparent, personnalisé</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-carbon sm:text-4xl">
              Un parcours clair, de la sélection au versement.
            </h2>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {[
              ["01", "Définissez votre profil", "Quelques réponses suffisent pour écarter les offres qui ne vous correspondent pas."],
              ["02", "Comparez ce qui compte", "Le gain net, le temps d’action, le budget à prévoir et le délai sont visibles."],
              ["03", "Suivez votre plan", "Des étapes concrètes vous guident, sans masquer les conditions du partenaire."],
            ].map(([number, title, copy]) => (
              <article key={number} className="rounded-2xl border border-[var(--color-border)] bg-white p-6">
                <p className="text-sm font-semibold text-voltage-violet">{number}</p>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-carbon">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-primary-dark text-white">
          <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-7 px-5 py-12 md:flex-row md:items-center md:px-8 md:py-14">
            <div>
              <p className="text-sm font-medium text-white/70">Votre prochaine étape</p>
              <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Découvrez les offres qui valent votre temps.
              </h2>
            </div>
            <Link href="/questionnaire" className="primz-button border-white/20 bg-white text-primary-dark hover:bg-sky-wash">
              Commencer mon estimation <span className="ml-2" aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <section className="mx-auto grid max-w-[1280px] items-center gap-10 px-5 py-16 md:grid-cols-2 md:px-8 md:py-20">
          <div>
            <p className="text-sm font-semibold text-voltage-violet">La transparence d’abord</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-carbon sm:text-4xl">
              Un montant lisible. Des conditions visibles.
            </h2>
          </div>
          <div className="rounded-2xl border border-[var(--color-border)] bg-sky-wash p-6">
            <p className="text-base leading-7 text-carbon">
              Les montants sont des estimations, jamais des garanties. Chaque fiche distingue le temps d’action du délai de versement et précise le budget à mobiliser.
            </p>
            <Link href="/conditions" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-voltage-violet hover:underline">
              Comprendre nos estimations <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>
      <footer className="border-t border-[var(--color-border)] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-5 px-5 py-7 text-sm md:px-8">
          <Link href="/" aria-label="Primz.store, accueil">
            <BrandLogo size={36} />
          </Link>
          <p className="text-[var(--color-muted)]">Les offres sont indicatives. Certains liens peuvent nous rémunérer.</p>
          <div className="flex flex-wrap gap-4 font-medium text-[var(--color-muted)]">
            <Link href="/confidentialite" className="hover:text-carbon">Confidentialité</Link>
            <Link href="/conditions" className="hover:text-carbon">Conditions</Link>
            <Link href="/mentions-legales" className="hover:text-carbon">Mentions légales</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
