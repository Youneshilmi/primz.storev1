import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import catalogue from "../data/catalogue_campagnes_belgique.json";
import { getPublishedCampaigns } from "../lib/published-campaigns";
import type { Campaign } from "../lib/types";

describe("published campaigns", () => {
  it("only exposes campaigns explicitly marked as published", () => {
    const campaigns = getPublishedCampaigns(catalogue.campagnes as Campaign[]);

    expect(campaigns.length).toBeGreaterThan(0);
    expect(campaigns.every((campaign) => campaign.statut_publication === "publiee")).toBe(true);
    expect(campaigns.map((campaign) => campaign.id).sort()).toEqual([
      "coinbase",
      "superpay-me",
      "gemsloot",
      "widilo",
      "ing-belgique",
      "freecash",
      "uber-eats",
      "blox-crypto",
      "igraal",
      "vinted",
    ].sort());
    expect(campaigns.map((campaign) => campaign.gain_net_eur)).toEqual(
      [...campaigns]
        .map((campaign) => campaign.gain_net_eur)
        .sort((left, right) => (right ?? Number.NEGATIVE_INFINITY) - (left ?? Number.NEGATIVE_INFINITY)),
    );
  });

  it("uses a local logo asset for each campaign with a verified logo", () => {
    const campaigns = getPublishedCampaigns(catalogue.campagnes as Campaign[]);

    for (const campaign of campaigns) {
      expect(campaign.logo_url).toMatch(/^\/logos\/[\w.-]+$/);
      expect(existsSync(resolve(process.cwd(), "public", campaign.logo_url.slice(1)))).toBe(true);
    }
  });
});
