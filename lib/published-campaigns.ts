import type { Campaign } from "@/lib/types";

export function sortCampaignsByNetGain<T extends { gain_net_eur: number | null }>(
  campaigns: readonly T[],
): T[] {
  return [...campaigns].sort((left, right) => {
    if (left.gain_net_eur === null) return right.gain_net_eur === null ? 0 : 1;
    if (right.gain_net_eur === null) return -1;
    return right.gain_net_eur - left.gain_net_eur;
  });
}

export function getPublishedCampaigns(campaigns: Campaign[]): Campaign[] {
  return sortCampaignsByNetGain(
    campaigns.filter((campaign) => campaign.statut_publication === "publiee"),
  );
}
