export interface FinanceInput {
  gain_brut_eur: number | null;
  gain_net_eur?: number | null;
  mise_de_depart_eur: number | null;
  depenses_requises_eur?: number | null;
  montant_recuperable_eur: number | null;
  frais_eventuels_eur?: number | null;
  mise_recuperable: string;
}

export function calculateGainNet(c: FinanceInput): number | null {
  if (c.gain_net_eur !== undefined) return c.gain_net_eur;
  if (c.gain_brut_eur === null) return null;
  const mise = c.mise_de_depart_eur ?? 0;
  const recuperable =
    c.mise_recuperable === "totalement"
      ? c.montant_recuperable_eur ?? mise
      : c.montant_recuperable_eur ?? 0;
  const frais = c.frais_eventuels_eur ?? 0;
  const depenses = c.depenses_requises_eur ?? 0;
  return c.gain_brut_eur - (mise - recuperable) - depenses - frais;
}

export function estimate(campaigns: Array<FinanceInput & { delai_estime_jours_max?: number | null }>) {
  const net = campaigns.map(calculateGainNet).filter((value): value is number => value !== null);
  const advance = campaigns.reduce(
    (sum, campaign) =>
      sum + (campaign.mise_de_depart_eur ?? 0) + (campaign.depenses_requises_eur ?? 0),
    0,
  );
  const delay = campaigns.reduce(
    (max, campaign) => Math.max(max, campaign.delai_estime_jours_max ?? 0),
    0,
  );
  return {
    gainNet: net.reduce((sum, value) => sum + value, 0),
    avanceMaximum: advance,
    delaiMaximum: delay,
  };
}
