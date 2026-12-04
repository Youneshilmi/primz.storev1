import { describe, expect, it } from "vitest";
import catalogue from "../data/catalogue_campagnes_belgique.json";
import type { Campaign } from "../lib/types";

describe("published campaign timing", () => {
  it("uses the supplied action, payout, and withdrawal-threshold values", () => {
    const campaigns = new Map(
      (catalogue.campagnes as Campaign[]).map((campaign) => [campaign.id, campaign]),
    );
    const expected = {
      coinbase: [20, 0, 0, null],
      "superpay-me": [180, 0, 0, 10],
      gemsloot: [180, 0, 0, 25],
      widilo: [5, 0, 0, 20],
      "ing-belgique": [20, 0, 0, null],
      freecash: [5, 0, 0, 20],
      "uber-eats": [5, 0, 0, null],
      "blox-crypto": [5, 0, 0, null],
      igraal: [5, 0, 0, 18],
      vinted: [null, 0, 0, null],
    } as const;

    for (const [id, [active, payoutMin, payoutMax, withdrawalThreshold]] of Object.entries(expected)) {
      const campaign = campaigns.get(id);
      expect(campaign).toBeDefined();
      expect(campaign).toMatchObject({
        duree_active_minutes: active,
        delai_estime_jours_min: payoutMin,
        delai_estime_jours_max: payoutMax,
        delai_versement_jours_min: payoutMin,
        delai_versement_jours_max: payoutMax,
      });

      expect(campaign?.seuil_retrait_eur ?? null).toBe(withdrawalThreshold);
    }
  });

  it("uses the supplied Vinted reward milestones and invitation link", () => {
    const campaign = (catalogue.campagnes as Campaign[]).find(({ slug }) => slug === "vinted");

    expect(campaign).toMatchObject({
      lien_affiliation: "https://www.vinted.be/invite/rhita2110/k3vWtm5ipziGt18el4gl0yg871g5nwuz0",
      gain_net_eur: 15,
      gain_indicatif: "15 € au total : 5 € après 3 annonces et 10 € après une vente admissible.",
      delai_estime_jours_min: 0,
      delai_estime_jours_max: 0,
      payout_badge: "Instantanée",
    });
  });

  it("marks campaigns with instant payout badges", () => {
    const campaigns = new Map(
      (catalogue.campagnes as Campaign[]).map((campaign) => [campaign.slug, campaign]),
    );
    const expectedSlugs = ["blox-crypto", "coinbase", "ing-belgique", "uber-eats", "vinted"];

    expect(
      [...campaigns.values()]
        .filter((campaign) => campaign.payout_badge === "Instantanée")
        .map((campaign) => campaign.slug)
        .sort(),
    ).toEqual(expectedSlugs);
  });
});
