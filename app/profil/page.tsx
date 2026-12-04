"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CampaignLogo } from "@/components/CampaignLogo";
import { InstantPayoutBadge } from "@/components/InstantPayoutBadge";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { formatActiveDuration, formatEuroAmount, formatPayoutDelay } from "@/lib/campaign-metrics";
import {
  campaignProgressResponseSchema,
  loadCampaignProgress,
  type CampaignProgressSummary,
} from "@/lib/campaign-progress";
import { loadOnboardingSummary, type OnboardingSummary } from "@/lib/onboarding-summary";

type ReadySummary = Extract<OnboardingSummary, { type: "ready" }>;

export default function ProfilPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<ReadySummary | null>(null);
  const [progress, setProgress] = useState<CampaignProgressSummary | null>(null);
  const [error, setError] = useState("");
  const [progressError, setProgressError] = useState("");
  const [updatingSlug, setUpdatingSlug] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = await loadOnboardingSummary();
        if (!active) return;
        if (result.type === "unauthenticated") {
          router.replace("/connexion?next=%2Fprofil");
          return;
        }
        if (result.type === "incomplete") {
          router.replace("/questionnaire");
          return;
        }
        const campaignProgress = await loadCampaignProgress();
        if (!active) return;
        setSummary(result);
        setProgress(campaignProgress);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Impossible de charger votre profil.");
      }
    }
    void load();
    return () => { active = false; };
  }, [router]);

  async function updateCampaignStatus(slug: string, completed: boolean) {
    setProgressError("");
    setUpdatingSlug(slug);
    try {
      const response = await fetch("/api/campaign-progress", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, status: completed ? "terminee" : "en_cours" }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Impossible d'enregistrer l'état de cette offre.",
        );
      }

      const parsed = campaignProgressResponseSchema.safeParse(payload);
      if (!parsed.success) throw new Error("Le suivi de vos offres est invalide.");
      setProgress(parsed.data);
    } catch (cause) {
      setProgressError(cause instanceof Error ? cause.message : "Impossible d'enregistrer l'état de cette offre.");
    } finally {
      setUpdatingSlug(null);
    }
  }

  const progressBySlug = new Map((progress?.items ?? []).map((item) => [item.slug, item]));
  const compatibleSlugs = new Set((summary?.campaigns ?? []).map((campaign) => campaign.slug));
  const otherTrackedItems = (progress?.items ?? []).filter((item) => !compatibleSlugs.has(item.slug));

  function completionCheckbox(slug: string, status: "en_cours" | "terminee" | undefined) {
    return (
      <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-carbon">
        <input
          type="checkbox"
          checked={status === "terminee"}
          disabled={updatingSlug !== null}
          onChange={(event) => void updateCampaignStatus(slug, event.currentTarget.checked)}
          className="h-4 w-4 accent-voltage-violet"
        />
        J’ai terminé cette offre
      </label>
    );
  }

  return (
    <div className="min-h-screen bg-sky-wash">
      <SiteHeader />
      <main className="mx-auto max-w-[1280px] px-5 py-10 md:px-8 md:py-14">
        {error ? (
          <section className="rounded-3xl border border-[var(--color-border)] bg-white p-8 text-center">
            <h1 className="text-3xl font-semibold tracking-tight text-carbon">Impossible de charger votre profil</h1>
            <p className="mt-4 text-sm text-[var(--color-muted)]" role="alert">{error}</p>
            <button type="button" onClick={() => window.location.reload()} className="primz-button primz-button-dark mt-6">Réessayer</button>
          </section>
        ) : !summary || !progress ? (
          <p className="py-20 text-center text-sm text-[var(--color-muted)]" role="status">Chargement de votre profil…</p>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="text-sm font-semibold text-voltage-violet">Votre espace</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-[-0.045em] text-carbon sm:text-4xl">Votre profil Primz</h1>
                <p className="mt-2 text-sm text-[var(--color-muted)]">Retrouvez vos estimations et suivez les offres commencées ou terminées.</p>
              </div>
              <Link href="/questionnaire?edit=1" className="primz-button primz-button-light">Mettre à jour mes réponses</Link>
            </div>

            <section className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-label="Résumé de votre profil">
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
              <div className="rounded-2xl border border-[var(--color-border)] bg-white p-5">
                <p className="text-xs font-medium text-[var(--color-muted)]">Gains déclarés</p>
                <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-carbon">
                  {formatEuroAmount(progress.totalClaimed)} €
                </p>
                <p className="mt-1 text-xs text-[var(--color-muted)]">Offres cochées comme terminées</p>
              </div>
            </section>
            <p className="mt-3 text-xs leading-5 text-[var(--color-muted)]">
              Le total reprend les montants nets indicatifs des offres que vous avez cochées; il ne confirme pas le versement du partenaire.
            </p>
            {progress.unconfirmedCompletedCount > 0 && (
              <p className="mt-3 text-xs leading-5 text-[var(--color-muted)]">
                Le montant de {progress.unconfirmedCompletedCount} offre{progress.unconfirmedCompletedCount > 1 ? "s" : ""} terminée{progress.unconfirmedCompletedCount > 1 ? "s" : ""} reste à confirmer et n’est pas inclus dans le total.
              </p>
            )}
            {progressError && <p className="mt-4 text-sm text-red-700" role="alert">{progressError}</p>}

            <section className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="rounded-3xl border border-[var(--color-border)] bg-white p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight text-carbon">Vos offres compatibles</h2>
                    <p className="mt-1 text-sm text-[var(--color-muted)]">Montant estimé et temps à consacrer à chaque offre.</p>
                  </div>
                  <Link href="/plan" className="text-sm font-semibold text-voltage-violet hover:underline">Voir mon plan →</Link>
                </div>
                {summary.campaigns.length ? (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {summary.campaigns.map((campaign) => {
                      const tracked = progressBySlug.get(campaign.slug);
                      return (
                      <article key={campaign.id} className="rounded-2xl border border-[var(--color-border)] bg-sky-wash p-4">
                        <div className="flex items-center gap-3">
                          <CampaignLogo company={campaign.company} logoUrl={campaign.logoUrl} size={40} />
                          <div>
                            <p className="font-semibold text-carbon">{campaign.company}</p>
                            {campaign.payoutBadge === "Instantanée" && (
                              <div className="mt-1"><InstantPayoutBadge /></div>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tracked?.status === "terminee" ? "bg-mint-pop text-voltage-violet" : tracked?.status === "en_cours" ? "bg-sunburst text-carbon" : "bg-white text-[var(--color-muted)]"}`}>
                            {tracked?.status === "terminee" ? "Terminée" : tracked?.status === "en_cours" ? "En cours" : "À démarrer"}
                          </span>
                          {completionCheckbox(campaign.slug, tracked?.status)}
                        </div>
                        <p className="mt-3 text-2xl font-semibold tracking-tight text-voltage-violet">
                          {campaign.netGain === null ? "À confirmer" : `${formatEuroAmount(campaign.netGain)} €`}
                        </p>
                        <p className="text-xs text-[var(--color-muted)]">gain net indicatif</p>
                        <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-muted)]">
                          <span>{campaign.activeMinutes === null ? "Temps à confirmer" : `${formatActiveDuration(campaign.activeMinutes)} d’action`}</span>
                          <span>Versement : {formatPayoutDelay(campaign.payoutMinDays, campaign.payoutMaxDays)}</span>
                          <span>{campaign.upfrontBudget === 0 ? "Aucun budget indiqué" : `${formatEuroAmount(campaign.upfrontBudget)} € à prévoir`}</span>
                        </div>
                        {campaign.withdrawalThreshold !== null && (
                          <p className="mt-2 text-xs text-[var(--color-muted)]">Seuil de retrait : {formatEuroAmount(campaign.withdrawalThreshold)} € minimum</p>
                        )}
                        {tracked?.status === "terminee" && (
                          <p className="mt-3 text-xs font-medium text-[var(--color-muted)]">
                            Gain déclaré : {tracked.amountClaimed === null ? "montant à confirmer" : `${formatEuroAmount(tracked.amountClaimed)} €`}
                          </p>
                        )}
                        <Link href={`/campagnes/${campaign.slug}`} className="mt-4 inline-flex text-sm font-semibold text-voltage-violet hover:underline">Voir les conditions →</Link>
                      </article>
                    );
                    })}
                  </div>
                ) : (
                  <div className="mt-5 rounded-2xl bg-sky-wash p-7 text-center">
                    <p className="font-semibold text-carbon">Aucune offre ne correspond actuellement à vos réponses.</p>
                    <Link href="/questionnaire?edit=1" className="primz-button primz-button-dark mt-5">Mettre à jour mon profil</Link>
                  </div>
                )}
              </div>

              <aside className="rounded-3xl border border-[var(--color-border)] bg-white p-5 sm:p-6">
                <p className="text-sm font-semibold text-voltage-violet">Prochaine étape</p>
                {summary.campaigns[0] ? (
                  <>
                    <h2 className="mt-3 text-xl font-semibold tracking-tight text-carbon">Commencez par {summary.campaigns[0].company}.</h2>
                    <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">Consultez les conditions et le guide avant de démarrer. Les primes restent soumises aux règles du partenaire.</p>
                    <Link href={`/campagnes/${summary.campaigns[0].slug}`} className="primz-button primz-button-dark mt-5 w-full">Ouvrir le guide</Link>
                  </>
                ) : (
                  <>
                    <h2 className="mt-3 text-xl font-semibold tracking-tight text-carbon">Votre profil est à jour.</h2>
                    <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">De nouvelles campagnes peuvent apparaître. Vous pouvez aussi revoir vos réponses.</p>
                    <Link href="/questionnaire?edit=1" className="primz-button primz-button-dark mt-5 w-full">Modifier mes réponses</Link>
                  </>
                )}
              </aside>
            </section>

            {otherTrackedItems.length > 0 && (
              <section className="mt-6 rounded-3xl border border-[var(--color-border)] bg-white p-5 sm:p-7">
                <h2 className="text-xl font-semibold tracking-tight text-carbon">Autres offres suivies</h2>
                <p className="mt-1 text-sm text-[var(--color-muted)]">Ces offres ne font plus partie de votre sélection actuelle.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {otherTrackedItems.map((item) => (
                    <article key={item.slug} className="rounded-2xl border border-[var(--color-border)] bg-sky-wash p-4">
                      <div className="flex items-center gap-3">
                        <CampaignLogo company={item.company} logoUrl={item.logoUrl} size={40} />
                        <p className="font-semibold text-carbon">{item.company}</p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "terminee" ? "bg-mint-pop text-voltage-violet" : "bg-sunburst text-carbon"}`}>
                          {item.status === "terminee" ? "Terminée" : "En cours"}
                        </span>
                        {completionCheckbox(item.slug, item.status)}
                      </div>
                      {item.status === "terminee" && (
                        <p className="mt-3 text-xs font-medium text-[var(--color-muted)]">
                          Gain déclaré : {item.amountClaimed === null ? "montant à confirmer" : `${formatEuroAmount(item.amountClaimed)} €`}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            )}

            <p className="mt-5 text-xs leading-5 text-[var(--color-muted)]">Les estimations sont indicatives. Certains gains peuvent être imposables et les conditions des partenaires peuvent évoluer.</p>
          </>
        )}
      </main>
    </div>
  );
}
