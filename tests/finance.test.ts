import { describe, expect, it } from "vitest";
import catalogue from "../data/catalogue_campagnes_belgique.json";
import { calculateGainNet, estimate } from "../lib/finance";
import type { Campaign } from "../lib/types";

describe("calcul financier", () => {
  it("calcule la gain net avec dépôt totalement récupérable", () => {
    expect(calculateGainNet({
      gain_brut_eur: 100,
      mise_de_depart_eur: 50,
      montant_recuperable_eur: 50,
      frais_eventuels_eur: 0,
      mise_recuperable: "totalement",
    })).toBe(100);
  });

  it("exclut les montants non confirmés", () => {
    expect(calculateGainNet({
      gain_brut_eur: null,
      mise_de_depart_eur: null,
      montant_recuperable_eur: null,
      mise_recuperable: "non_applicable",
    })).toBeNull();
  });

  it("respecte le net éditorial confirmé lorsqu'il est renseigné", () => {
    expect(calculateGainNet({
      gain_brut_eur: 100,
      gain_net_eur: 75,
      mise_de_depart_eur: 0,
      montant_recuperable_eur: null,
      mise_recuperable: "non_applicable",
    })).toBe(75);
  });

  it("déduit les dépenses requises du gain net et du budget initial", () => {
    const campaign = {
      gain_brut_eur: 100,
      mise_de_depart_eur: 0,
      depenses_requises_eur: 25,
      montant_recuperable_eur: null,
      mise_recuperable: "non_applicable",
    };
    expect(calculateGainNet(campaign)).toBe(75);
    expect(estimate([campaign]).avanceMaximum).toBe(25);
  });

  it("additionne les avances et prend le délai le plus long", () => {
    expect(estimate([
      { gain_brut_eur:50, mise_de_depart_eur:0, montant_recuperable_eur:null, mise_recuperable:"non_applicable", delai_estime_jours_max:90 },
      { gain_brut_eur:100, mise_de_depart_eur:50, montant_recuperable_eur:50, mise_recuperable:"totalement", delai_estime_jours_max:120 },
    ])).toEqual({ gainNet:150, avanceMaximum:50, delaiMaximum:120 });
  });

  it("uses the corrected BLOX net gain and Coinbase recoverable stake", () => {
    const campaigns = catalogue.campagnes as Campaign[];
    const blox = campaigns.find((campaign) => campaign.id === "blox-crypto");
    const coinbase = campaigns.find((campaign) => campaign.id === "coinbase");
    if (!blox || !coinbase) throw new Error("Campaign fixture is missing");

    expect(blox.gain_net_eur).toBe(10);
    expect(coinbase.mise_recuperable).toBe("totalement");
    expect(calculateGainNet({ ...coinbase, gain_net_eur: undefined })).toBe(40);
  });
});
