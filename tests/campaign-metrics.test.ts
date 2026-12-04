import { describe, expect, it } from "vitest";
import { formatActiveDuration, formatEuroAmount, formatPayoutDelay } from "../lib/campaign-metrics";

describe("campaign metrics", () => {
  it("formats euro amounts using Belgian French conventions", () => {
    expect(formatEuroAmount(40)).toBe("40");
    expect(formatEuroAmount(2.5)).toBe("2,50");
    expect(formatEuroAmount(8.333)).toBe("8,33");
  });

  it("formats active time without hiding unknown values", () => {
    expect(formatActiveDuration(25)).toBe("25 min");
    expect(formatActiveDuration(60)).toBe("1 h");
    expect(formatActiveDuration(75)).toBe("1 h 15 min");
    expect(formatActiveDuration(null)).toBe("À confirmer");
  });

  it("formats the expected payout window", () => {
    expect(formatPayoutDelay(1, 7)).toBe("1–7 jours");
    expect(formatPayoutDelay(2, 2)).toBe("2 jours");
    expect(formatPayoutDelay(0, 2)).toBe("Sous 48 h");
    expect(formatPayoutDelay(0, 0)).toBe("Immédiat");
    expect(formatPayoutDelay(null, 14)).toBe("Jusqu’à 14 jours");
    expect(formatPayoutDelay(null, null)).toBe("À confirmer");
  });
});
