import { describe, expect, it } from "vitest";
import catalogue from "../data/catalogue_campagnes_belgique.json";

describe("campaign catalogue", () => {
  it("does not include retired offers", () => {
    const retiredIds = ["yoin", "bunq", "bitvavo", "totalenergies-be"];
    const campaignIds = catalogue.campagnes.map((campaign) => campaign.id);

    for (const id of retiredIds) {
      expect(campaignIds).not.toContain(id);
    }
  });
});
