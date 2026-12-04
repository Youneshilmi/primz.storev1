import { describe, expect, it } from "vitest";
import {
  calculateAge,
  getVisibleQuestions,
  QUESTION_BY_ID,
  validateAnswer,
  type AnswerMap,
} from "../lib/questionnaire";
import { calculateQuestionnaireEstimate } from "../lib/questionnaire-estimate";
import { getQuestionnaireSeedData } from "../lib/questionnaire-seed";
import type { EligibilityCampaign } from "../lib/eligibility";

function campaign(overrides: Partial<EligibilityCampaign> = {}): EligibilityCampaign {
  return {
    id: "offer",
    categorie: "banque_neobanque",
    statut_publication: "publiee",
    lien_affiliation: "https://example.com",
    code_parrainage: "",
    date_debut: null,
    date_fin: null,
    quota_parrain_max: null,
    quota_utilise: 0,
    pays_eligibles: ["BE"],
    age_min: 18,
    mise_de_depart_eur: 20,
    depenses_requises_eur: 0,
    foyer_exclu: false,
    appareils: ["iphone"],
    eligibilite: { inclusion: [], exclusion: [], autres_conditions: [] },
    gain_brut_eur: 50,
    gain_net_eur: 50,
    mise_recuperable: "totalement",
    montant_recuperable_eur: 20,
    frais_eventuels_eur: 0,
    delai_estime_jours_max: 20,
    ...overrides,
  };
}

describe("questionnaire Primz", () => {
  it("demande l'accord avant les réponses personnelles", () => {
    expect(getVisibleQuestions("discover", {})[0]?.id).toBe("q17");
  });

  it("affiche les questions de comptes selon les catégories choisies", () => {
    expect(getVisibleQuestions("details", { q14: ["cashback_shopping"] }).map((question) => question.id))
      .toContain("q11");
    expect(getVisibleQuestions("details", { q14: ["cashback_shopping"] }).map((question) => question.id))
      .not.toContain("q8");
  });

  it("affiche le consentement crypto pour la catégorie crypto ou Surprenez-moi", () => {
    expect(getVisibleQuestions("details", { q14: ["crypto"] }).map((question) => question.id))
      .toContain("q15");
    expect(getVisibleQuestions("details", { q14: ["unknown"] }).map((question) => question.id))
      .toContain("q15");
    expect(getVisibleQuestions("details", { q14: ["unknown"] }).map((question) => question.id))
      .not.toContain("q10");
  });

  it("inclut la confirmation de majorité dans le seed du questionnaire", () => {
    const { questions, options } = getQuestionnaireSeedData();
    expect(questions.some((question) => question.id === "q21" && question.is_active)).toBe(true);
    expect(options).toContainEqual(expect.objectContaining({
      id: "q21-true",
      question_id: "q21",
      value: "true",
    }));
  });

  it("empêche de combiner une réponse exclusive avec un autre choix", () => {
    const devices = QUESTION_BY_ID.get("q7");
    if (!devices) throw new Error("Question appareil manquante");
    expect(validateAnswer(devices, ["none", "iphone"])).toContain("ne peut pas être combiné");
    expect(validateAnswer(devices, ["iphone", "iphone"])).toContain("plusieurs fois");
  });

  it("valide les dates calendaires et calcule correctement l'âge", () => {
    const birthDate = QUESTION_BY_ID.get("q1");
    if (!birthDate) throw new Error("Question de date manquante");
    expect(validateAnswer(birthDate, "2000-02-31")).toBe("Saisissez une date valide.");
    expect(calculateAge("2008-07-12", new Date("2026-07-11T12:00:00Z"))).toBe(17);
    expect(calculateAge("2008-07-12", new Date("2026-07-12T12:00:00Z"))).toBe(18);
  });

  it("calcule une estimation à partir des offres éligibles, sans inventer de campagne", () => {
    const answers: AnswerMap = {
      q1: "1990-01-01",
      q2: "BE",
      q3: "50",
      q4: "30",
      q7: ["iphone"],
      q14: ["banque_neobanque"],
    };
    const estimate = calculateQuestionnaireEstimate(
      answers,
      [campaign(), campaign({ id: "unpublished", statut_publication: "brouillon" })],
      new Date("2026-06-01T00:00:00Z"),
    );
    expect(estimate.eligibleCount).toBe(1);
    expect(estimate.gainNet).toBe(50);
    expect(estimate.provisional).toBe(true);

    expect(calculateQuestionnaireEstimate(
      { ...answers, q4: "7" },
      [campaign()],
      new Date("2026-06-01T00:00:00Z"),
    ).eligibleCount).toBe(0);
    expect(calculateQuestionnaireEstimate(
      answers,
      [campaign({ appareils: ["android"] })],
      new Date("2026-06-01T00:00:00Z"),
    ).eligibleCount).toBe(0);

    const none = calculateQuestionnaireEstimate(answers, [], new Date("2026-06-01T00:00:00Z"));
    expect(none.eligibleCount).toBe(0);
    expect(none.gainNet).toBeNull();
  });

  it("classe les offres par gain net décroissant, avec les montants inconnus en dernier", () => {
    const answers: AnswerMap = {
      q17: "true",
      q1: "1990-01-01",
      q2: "BE",
      q3: "50",
      q5: "under1",
      q14: ["banque_neobanque"],
      q4: "anytime",
      q7: ["iphone"],
      q13: "Non",
    };
    const estimate = calculateQuestionnaireEstimate(
      answers,
      [
        campaign({ id: "long", gain_net_eur: 90, duree_active_minutes: 90 }),
        campaign({ id: "short", gain_net_eur: 30, duree_active_minutes: 30 }),
        campaign({ id: "unknown", gain_net_eur: null, duree_active_minutes: 10 }),
      ],
      new Date("2026-06-01T00:00:00Z"),
    );
    expect(estimate.eligibleCampaignIds).toEqual(["long", "short", "unknown"]);
  });

  it("traite Plus de 50 € comme un budget sans plafond codé en dur", () => {
    const estimate = calculateQuestionnaireEstimate(
      {
        q21: "true",
        q3: "99999",
        q14: ["banque_neobanque"],
      },
      [campaign({ mise_de_depart_eur: 120 })],
    );
    expect(estimate.eligibleCampaignIds).toEqual(["offer"]);
  });

  it("étend Surprenez-moi aux catégories actives tout en exigeant le consentement crypto", () => {
    const answers: AnswerMap = {
      q21: "true",
      q3: "0",
      q14: ["unknown"],
      q15: "true",
    };
    const estimate = calculateQuestionnaireEstimate(
      answers,
      [campaign({ categorie: "crypto", mise_de_depart_eur: 0 })],
    );
    expect(estimate.eligibleCampaignIds).toEqual(["offer"]);
    expect(estimate.provisional).toBe(true);

    const withoutConsent = calculateQuestionnaireEstimate(
      { q21: "true", q3: "0", q14: ["unknown"] },
      [campaign({ categorie: "crypto", mise_de_depart_eur: 0 })],
    );
    expect(withoutConsent.eligibleCampaignIds).toEqual([]);
  });
});
