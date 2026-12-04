import { describe, expect, it } from "vitest";
import { computeEligibility, type UserProfile } from "../lib/eligibility";
import type { Campaign } from "../lib/types";

function campaign(overrides: Partial<Campaign>): Campaign {
  return {
    id:"test", slug:"test", nom:"Test", entreprise:"Test", categorie:"banque_neobanque",
    accroche:"", description:"", gain_brut_eur:100, gain_net_eur:100, gain_parrain_eur:null,
    mise_de_depart_eur:50, mise_recuperable:"totalement", montant_recuperable_eur:50,
    frais_eventuels_eur:0, depenses_requises_eur:0, delai_estime_jours_min:30,
    delai_estime_jours_max:120, duree_active_minutes:30, difficulte:2, score_facilite:3,
    appareils:["tous"], pays_eligibles:["BE"], age_min:18, foyer_exclu:true,
    lien_affiliation:"https://example.com", code_parrainage:"", logo_url:"",
    statut_publication:"publiee", date_debut:null, date_fin:null,
    derniere_verification_offre:"2026-12-01", quota_parrain_max:null, quota_utilise:0,
    fiabilite_donnees:"bonne", regles_programme_verifiees:true,
    eligibilite:{ inclusion:["Résident en Belgique"], exclusion:[], autres_conditions:[] },
    etapes:[], avertissements:[], points_a_confirmer:[], sources:[],
    fiabilite_enquete:null,
    ...overrides,
  };
}

describe("eligibilité", () => {
  it("masque une campagne si la banque est déjà utilisée", () => {
    const keytrade = campaign({
      eligibilite:{ inclusion:["Résident en Belgique"], exclusion:[{question:"Q8",option:"Keytrade Bank"}], autres_conditions:[] },
    });
    const profile: UserProfile = { country:"BE", existingAccounts:["Keytrade Bank"], categories:["banque_neobanque"] };
    expect(computeEligibility(profile,[keytrade]).eligible).toHaveLength(0);
  });

  it("accepte une campagne publiée avec un code partenaire sans URL", () => {
    const offer = campaign({ lien_affiliation: "", code_parrainage: "EATS-CODE" });
    const profile: UserProfile = { country:"BE", categories:["banque_neobanque"] };
    expect(computeEligibility(profile,[offer]).eligible).toHaveLength(1);
  });

  it("inclut les dépenses requises dans le budget et le mode 0 €", () => {
    const offer = campaign({ mise_de_depart_eur: 0, depenses_requises_eur: 25 });
    expect(computeEligibility({ country:"BE", budget:20 },[offer]).eligible).toHaveLength(0);
    expect(computeEligibility({ country:"BE", budget:25 },[offer]).eligible).toHaveLength(1);
    expect(computeEligibility({ country:"BE", zeroEuroMode:true },[offer]).eligible).toHaveLength(0);
  });

  it("applique le mode 0 € sans contourner les autres règles", () => {
    const offer = campaign({ mise_de_depart_eur:50 });
    const profile: UserProfile = { country:"BE", zeroEuroMode:true, categories:["banque_neobanque"] };
    expect(computeEligibility(profile,[offer]).eligible).toHaveLength(0);
  });

  it("accepte une confirmation de majorité sans collecter la date de naissance", () => {
    const offer = campaign({});
    expect(computeEligibility(
      { country: "BE", adultConfirmed: true, categories: ["banque_neobanque"] },
      [offer],
    ).eligible).toHaveLength(1);
  });

  it("retire les campagnes expirées", () => {
    const expired = campaign({ date_fin:"2026-11-30" });
    expect(computeEligibility({ country:"BE", categories:["banque_neobanque"] },[expired],new Date("2026-12-01")).eligible).toHaveLength(0);
  });

  it("retire les campagnes dont le quota est atteint", () => {
    const full = campaign({ quota_parrain_max:10, quota_utilise:10 });
    expect(computeEligibility({ country:"BE", categories:["banque_neobanque"] },[full]).eligible).toHaveLength(0);
  });
});
