import type { Campaign } from "./types";

export interface PlanWeights {
  facilite: number;
  zeroEuro: number;
  rapidite: number;
  gain: number;
  urgence: number;
  temps: number;
}

export const defaultWeights: PlanWeights = {
  facilite: 25,
  zeroEuro: 25,
  rapidite: 15,
  gain: 20,
  urgence: 10,
  temps: 5,
};

export function planCampaigns(campaigns: Campaign[], weights = defaultWeights) {
  return [...campaigns]
    .filter((campaign) => campaign.categorie !== "crypto" && campaign.categorie !== "jeux_argent")
    .sort((a, b) => scoreCampaign(b, weights) - scoreCampaign(a, weights))
    .map((campaign, index) => ({
      campaign,
      order: index + 1,
      score: scoreCampaign(campaign, weights),
    }));
}

function scoreCampaign(campaign: Campaign, weights: PlanWeights) {
  const miseZero = (campaign.mise_de_depart_eur ?? 0) === 0 ? 100 : 0;
  const maximumDelay = campaign.delai_estime_jours_max;
  const rapidite = maximumDelay !== null
    ? Math.max(0, 100 - maximumDelay)
    : 50;
  const gain = Math.min(100, (campaign.gain_net_eur ?? 0) * 0.8);
  return (
    ((campaign.score_facilite ?? 1) / 5) * weights.facilite +
    (miseZero / 100) * weights.zeroEuro +
    (rapidite / 100) * weights.rapidite +
    (gain / 100) * weights.gain +
    (maximumDelay !== null && maximumDelay <= 7 ? 100 : 0) *
      (weights.urgence / 100) +
    50 * (weights.temps / 100)
  );
}
