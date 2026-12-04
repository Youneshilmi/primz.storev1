"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CampaignLogo } from "@/components/CampaignLogo";
import { InstantPayoutBadge } from "@/components/InstantPayoutBadge";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { formatActiveDuration, formatEuroAmount, formatPayoutDelay } from "@/lib/campaign-metrics";
import { loadOnboardingSummary, type OnboardingSummary } from "@/lib/onboarding-summary";

type ReadySummary = Extract<OnboardingSummary, { type: "ready" }>;

export default function PlanPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<ReadySummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = await loadOnboardingSummary();
        if (!active) return;
        if (result.type === "unauthenticated") {
          router.replace("/connexion?next=%2Fplan");
          return;
        }
        if (result.type === "incomplete") {
          router.replace("/questionnaire");
          return;
        }
        setSummary(result);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Impossible de charger votre plan.");
      }
    }
    void load();
    return () => { active = false; };
  }, [router]);

  return (
    <div className="min-h-screen bg-sky-wash">
      <SiteHeader />
      <main className="mx-auto max-w-[1280px] px-5 py-10 md:px-8 md:py-14">
        {error ? (
          <section className="rounded-3xl border border-[var(--color-border)] bg-white p-8 text-center">
            <h1 className="text-3xl font-semibold tracking-tight text-carbon">Impossible de charger votre plan</h1>
            <p className="mt-4 text-sm text-[var(--color-muted)]" role="alert">{error}</p>
            <button type="button" onClick={() => window.location.reload()} className="primz-button primz-button-dark mt-6">Réessayer</button>
          </section>
        ) : !summary ? (
          <p className="py-20 text-center text-sm text-[var(--color-muted)]" role="status">Préparation de votre plan personnalisé…</p>
        ) : (
          <>
            <div className="rounded-3xl border border-[var(--color-border)] bg-white p-6 sm:p-8">
              <p className="text-sm font-semibold text-voltage-violet">Votre espace · plan personnalisé</p>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
                <div>
                  <h1 className="text-3xl font-semibold tracking-[-0.045em] text-carbon sm:text-4xl">Un plan adapté à votre profil</h1>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--color-muted)]">
                    Priorisez les offres selon votre temps disponible, votre budget et les conditions à remplir.
                  </p>
                </div>
                <Link href="/questionnaire?edit=1" className="primz-button primz-button-light">Modifier mes réponses</Link>
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-primary-dark p-5 text-white">
                <p className="text-xs font-medium text-white/75">Potentiel net indicatif</p>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.05em]">
                  {summary.estimate.gainNet === null ? "À confirmer" : `${formatEuroAmount(summary.estimate.gainNet)} €`}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--color-border)] bg-white p-5">
                <p className="text-xs font-medium text-[var(--color-muted)]">Offres compatibles</p>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-carbon">{summary.estimate.eligibleCount}</p>
              </div>
              <div className="rounded-2xl border border-[var(--color-border)] bg-white p-5">
                <p className="text-xs font-medium text-[var(--color-muted)]">Budget initial à prévoir</p>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-carbon">
                  {summary.estimate.avanceTotale === null ? "À confirmer" : `${formatEuroAmount(summary.estimate.avanceTotale)} €`}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--color-border)] bg-white p-5">
                <p className="text-xs font-medium text-[var(--color-muted)]">Délai de versement max.</p>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-carbon">
                  {summary.estimate.delaiMaximum === null ? "À confirmer" : `${summary.estimate.delaiMaximum} j`}
                </p>
              </div>
            </div>

            {summary.estimate.provisional && (
              <p className="mt-4 rounded-xl bg-sunburst px-4 py-3 text-sm text-carbon">
                Certaines réponses restent à confirmer; vérifiez les conditions officielles avant de commencer.
              </p>
            )}

            {summary.campaigns.length ? (
              <section className="mt-9">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight text-carbon">Vos offres compatibles</h2>
                    <p className="mt-1 text-sm text-[var(--color-muted)]">Comparez le montant net au temps d’action nécessaire.</p>
                  </div>
                  <Link href="/campagnes" className="text-sm font-semibold text-voltage-violet hover:underline">Tout le catalogue →</Link>
                </div>
                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  {summary.campaigns.slice(0, 6).map((campaign) => (
                    <article key={campaign.id} className="rounded-2xl border border-[var(--color-border)] bg-white p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <CampaignLogo company={campaign.company} logoUrl={campaign.logoUrl} size={44} />
                          <div>
                            <p className="text-lg font-semibold text-carbon">{campaign.company}</p>
                            {campaign.payoutBadge === "Instantanée" && (
                              <div className="mt-1"><InstantPayoutBadge /></div>
                            )}
                            <p className="mt-1 text-sm text-[var(--color-muted)]">
                              {campaign.activeMinutes === null ? "Temps d’action à confirmer" : `${formatActiveDuration(campaign.activeMinutes)} d’action estimée`} · {formatPayoutDelay(campaign.payoutMinDays, campaign.payoutMaxDays)}
                            </p>
                            {campaign.withdrawalThreshold !== null && (
                              <p className="mt-1 text-xs text-[var(--color-muted)]">Seuil : {formatEuroAmount(campaign.withdrawalThreshold)} € minimum</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-semibold tracking-tight text-voltage-violet">
                            {campaign.netGain === null ? "À confirmer" : `${formatEuroAmount(campaign.netGain)} €`}
                          </p>
                          <p className="text-xs text-[var(--color-muted)]">gain net indicatif</p>
                        </div>
                      </div>
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
                        <p className="text-xs text-[var(--color-muted)]">
                          {campaign.upfrontBudget === 0 ? "Aucun budget initial indiqué" : `${formatEuroAmount(campaign.upfrontBudget)} € à prévoir au départ`}
                        </p>
                        <Link href={`/campagnes/${campaign.slug}`} className="text-sm font-semibold text-voltage-violet hover:underline">Voir les conditions →</Link>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ) : (
              <section className="mt-6 rounded-2xl border border-[var(--color-border)] bg-white p-8 text-center">
                <h2 className="text-xl font-semibold text-carbon">Aucune offre ne correspond pour le moment.</h2>
                <p className="mt-3 text-sm text-[var(--color-muted)]">Vous pourrez revoir vos réponses plus tard; les campagnes disponibles évoluent.</p>
                <Link href="/questionnaire" className="primz-button primz-button-dark mt-5">Mettre à jour mon profil</Link>
              </section>
            )}
            <p className="mt-6 text-xs leading-5 text-[var(--color-muted)]">
              Estimations indicatives. Les crédits sont comptés à leur valeur; les gains aléatoires sont exclus. Les conditions officielles peuvent changer.
            </p>
          </>
        )}
      </main>
    </div>
  );
}
