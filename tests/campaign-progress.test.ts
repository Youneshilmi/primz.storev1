import { describe, expect, it } from "vitest";
import { summarizeClaimedGains, type CampaignProgressItem } from "../lib/campaign-progress";

function item(status: CampaignProgressItem["status"], amountClaimed: number | null): CampaignProgressItem {
  return {
    slug: "example",
    company: "Example",
    logoUrl: null,
    status,
    amountClaimed,
    startedAt: null,
    completedAt: null,
  };
}

describe("claimed campaign gains", () => {
  it("adds only known amounts for completed offers", () => {
    expect(summarizeClaimedGains([
      item("en_cours", 40),
      item("terminee", 12.5),
      item("terminee", 7.5),
      item("terminee", null),
    ])).toEqual({ totalClaimed: 20, unconfirmedCompletedCount: 1 });
  });
});
