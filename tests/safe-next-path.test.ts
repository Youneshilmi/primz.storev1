import { describe, expect, it } from "vitest";
import { getSafeNextPath } from "../lib/safe-next-path";

describe("getSafeNextPath", () => {
  it("preserves same-origin paths and their query strings", () => {
    expect(getSafeNextPath("/campagnes/demo?source=profile", "https://primz.store"))
      .toBe("/campagnes/demo?source=profile");
  });

  it("rejects external and protocol-relative redirect targets", () => {
    expect(getSafeNextPath("https://evil.example/steal", "https://primz.store"))
      .toBe("/questionnaire");
    expect(getSafeNextPath("//evil.example/steal", "https://primz.store"))
      .toBe("/questionnaire");
  });
});
