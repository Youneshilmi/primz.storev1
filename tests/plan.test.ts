import { describe, expect, it } from "vitest";
import catalogue from "../data/catalogue_campagnes_belgique.json";
import { planCampaigns } from "../lib/plan";
import type { Campaign } from "../lib/types";

describe("campaign plan ranking", () => {
  it("treats immediate payout as a known fast delay", () => {
    const widilo = (catalogue.campagnes as Campaign[]).find((campaign) => campaign.id === "widilo");
    if (!widilo) throw new Error("Widilo campaign fixture is missing");
    const unknownDelay = { ...widilo, id: "unknown-delay", delai_estime_jours_max: null };
    const immediate = { ...widilo, id: "immediate", delai_estime_jours_max: 0 };

    expect(planCampaigns([unknownDelay, immediate])[0].campaign.id).toBe("immediate");
  });
});
