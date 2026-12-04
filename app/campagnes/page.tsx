import Link from "next/link";
import catalogue from "@/data/catalogue_campagnes_belgique.json";
import { CampaignLogo } from "@/components/CampaignLogo";
import { InstantPayoutBadge } from "@/components/InstantPayoutBadge";
import { SiteHeader } from "@/components/SiteHeader";
import { formatActiveDuration, formatEuroAmount, formatPayoutDelay } from "@/lib/campaign-metrics";
import { getPublishedCampaigns } from "@/lib/published-campaigns";
import type { Campaign } from "@/lib/types";

export const metadata = { title: "Les offres — primz.store" };

const campaignFamilies: Record<string, string> = {
  banque_neobanque: "Banque & néobanque",
  courtier_investissement: "Investissement",
  crypto: "Crypto",
  cashback_shopping: "Cashback & shopping",
  enquetes_remuneres: "Enquêtes rémunérées",
  play_to_earn: "Jeux rémunérés",
  telecom_energie: "Télécom & énergie",
  services_applications: "Applis & services",
  jeux_argent: "Jeux d'argent",
};

function getBudgetLabel(campaign: Campaign) {
  if (campaign.mise_de_depart_eur !== null) {
    return `${formatEuroAmount(campaign.mise_de_depart_eur + campaign.depenses_requises_eur)} €`;
  }
  if (campaign.depenses_requises_eur > 0) return `${formatEuroAmount(campaign.depenses_requises_eur)} € de dépenses`;
  return "À confirmer";
}

export default function CampagnesPage() {
  const campaigns = getPublishedCampaigns(catalogue.campagnes as Campaign[]);

  return (
    <div className="min-h-screen bg-sky-wash">
      <SiteHeader />
      <main className="mx-auto max-w-[1280px] px-5 py-12 md:px-8 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-voltage-violet">Le catalogue · Belgique</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-carbon sm:text-5xl">
              Des offres à comparer en toute clarté
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--color-muted)]">
              Regardez le gain net, le temps d’action et le délai de versement avant de choisir. Les montants restent soumis aux conditions de chaque partenaire.
            </p>
          </div>
          <span className="rounded-xl border border-[var(--color-border)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--color-muted)]">
            {campaigns.length} offres disponibles
          </span>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--color-muted)]">
          <span className="rounded-full bg-white px-3 py-1.5">Triées par gain net décroissant</span>
          <span className="rounded-full bg-white px-3 py-1.5">Temps d’action</span>
          <span className="rounded-full bg-white px-3 py-1.5">Délai de versement</span>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {campaigns.map((campaign) => {
            const family = campaignFamilies[campaign.categorie] ?? campaign.categorie.replaceAll("_", " ");
            const gain = campaign.gain_net_eur !== null
              ? `+${formatEuroAmount(campaign.gain_net_eur)} €`
              : campaign.gain_indicatif ?? "À confirmer";
            return (
              <Link
                key={campaign.id}
                href={`/campagnes/${campaign.slug}`}
                aria-label={`Voir le guide de ${campaign.entreprise}`}
                className={`group flex min-h-[310px] flex-col rounded-2xl p-5 transition-all hover:-translate-y-1 sm:p-6 ${
                  campaign.payout_badge === "Instantanée"
                    ? "border-2 border-holly-red bg-lavender shadow-[0_10px_28px_rgba(155,43,61,0.16)] hover:border-holly-red hover:shadow-[0_18px_42px_rgba(155,43,61,0.23)]"
                    : "border border-[var(--color-border)] bg-white hover:border-voltage-violet/40 hover:shadow-[0_16px_40px_rgba(23,36,30,0.08)]"
                }`}
              >
                {campaign.payout_badge === "Instantanée" && (
                  <div className="-mx-5 -mt-5 mb-4 flex justify-center rounded-t-xl border-b border-holiday-gold bg-sunburst px-5 py-3 sm:-mx-6 sm:-mt-6">
                    <InstantPayoutBadge />
                  </div>
                )}
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-sky-wash px-3 py-1.5 text-xs font-semibold text-[var(--color-muted)]">
                    {family}
                  </span>
                  <div className="flex flex-wrap justify-end gap-2">
                    {campaign.fiabilite_donnees === "faible" && (
                      <span className="rounded-full bg-sunburst px-2.5 py-1 text-[10px] font-semibold text-carbon">
                        À vérifier
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-3">
                  <CampaignLogo company={campaign.entreprise} logoUrl={campaign.logo_url} />
                  <h2 className="text-xl font-semibold tracking-tight text-carbon">{campaign.entreprise}</h2>
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--color-muted)]">{campaign.accroche}</p>

                <div className="mt-6 flex items-end justify-between gap-3 border-t border-[var(--color-border)] pt-5">
                  <div>
                    <p className="text-xs font-medium text-[var(--color-muted)]">
                      {campaign.gain_net_eur !== null ? "Gain net estimé" : "Gain communiqué"}
                    </p>
                    <p className={`mt-1 font-semibold ${campaign.gain_net_eur !== null ? "text-4xl leading-none tracking-[-0.055em] text-voltage-violet" : "max-w-[250px] text-base leading-6 text-carbon"}`}>
                      {gain}
                    </p>
                  </div>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-wash text-lg text-voltage-violet transition-colors group-hover:bg-mint-pop" aria-hidden="true">→</span>
                </div>

                <div className="mt-auto grid grid-cols-2 gap-3 pt-5">
                  <div>
                    <p className="text-[11px] font-medium text-[var(--color-muted)]">Temps d’action</p>
                    <p className="mt-1 text-sm font-semibold text-carbon">{formatActiveDuration(campaign.duree_active_minutes)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[var(--color-muted)]">Versement estimé</p>
                    <p className="mt-1 text-sm font-semibold text-carbon">
                      {formatPayoutDelay(campaign.delai_estime_jours_min, campaign.delai_estime_jours_max)}
                    </p>
                  </div>
                  <p className="col-span-2 text-xs text-[var(--color-muted)]">Budget à prévoir : {getBudgetLabel(campaign)}</p>
                  {campaign.seuil_retrait_eur !== null && campaign.seuil_retrait_eur !== undefined && (
                    <p className="col-span-2 text-xs text-[var(--color-muted)]">
                      Seuil de retrait : {formatEuroAmount(campaign.seuil_retrait_eur)} € minimum
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
