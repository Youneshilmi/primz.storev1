import type { Campaign } from "./types";

export interface UserProfile {
  birthDate?: string;
  adultConfirmed?: boolean;
  country?: string;
  budget?: number;
  maxWaitDays?: number;
  categories?: string[];
  devices?: string[];
  existingAccounts?: string[];
  householdExcluded?: boolean;
  zeroEuroMode?: boolean;
  answers?: Record<string, unknown>;
}

export interface EligibilityResult {
  eligible: EligibilityCampaign[];
  exclusions: Record<string, string[]>;
}

export type EligibilityCampaign = Omit<
  Pick<
    Campaign,
    | "id"
    | "categorie"
    | "statut_publication"
    | "lien_affiliation"
    | "code_parrainage"
    | "date_debut"
    | "date_fin"
    | "quota_parrain_max"
    | "quota_utilise"
    | "pays_eligibles"
    | "age_min"
    | "mise_de_depart_eur"
    | "depenses_requises_eur"
    | "duree_active_minutes"
    | "foyer_exclu"
    | "appareils"
    | "eligibilite"
    | "gain_brut_eur"
    | "gain_net_eur"
    | "mise_recuperable"
    | "montant_recuperable_eur"
    | "frais_eventuels_eur"
    | "delai_estime_jours_max"
  >,
  "duree_active_minutes"
> & { duree_active_minutes?: number | null };

function publishedAndValid(campaign: EligibilityCampaign, now: Date): boolean {
  if (campaign.statut_publication !== "publiee") return false;
  if (!campaign.lien_affiliation && !campaign.code_parrainage) return false;
  if (campaign.date_debut && new Date(campaign.date_debut) > now) return false;
  if (campaign.date_fin && new Date(campaign.date_fin) < now) return false;
  if (campaign.quota_parrain_max !== null &&
      (campaign.quota_utilise ?? 0) >= campaign.quota_parrain_max) return false;
  if (campaign.categorie === "jeux_argent") return false;
  return true;
}

export function computeEligibility(
  profile: UserProfile,
  campaigns: EligibilityCampaign[],
  now = new Date(),
): EligibilityResult {
  const eligible: EligibilityCampaign[] = [];
  const exclusions: Record<string, string[]> = {};

  for (const campaign of campaigns) {
    const reasons: string[] = [];
    if (!publishedAndValid(campaign, now)) {
      reasons.push("Offre non publiée, expirée, sans lien ni code, ou quota atteint");
    }
    if (campaign.pays_eligibles?.length &&
        profile.country &&
        !campaign.pays_eligibles.includes(profile.country)) {
      reasons.push("Pays non couvert");
    }
    if (campaign.age_min && profile.birthDate) {
      const birth = new Date(profile.birthDate);
      const age = now.getUTCFullYear() - birth.getUTCFullYear();
      const reachedBirthday =
        now.getUTCMonth() > birth.getUTCMonth() ||
        (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() >= birth.getUTCDate());
      if (age - (reachedBirthday ? 0 : 1) < campaign.age_min) reasons.push("Mineur");
    } else if (campaign.age_min && profile.adultConfirmed && campaign.age_min > 18) {
      reasons.push("Âge minimum supérieur à 18 ans à confirmer");
    }
    const requiredFunds =
      (campaign.mise_de_depart_eur ?? 0) + (campaign.depenses_requises_eur ?? 0);
    if (profile.zeroEuroMode && requiredFunds > 0) {
      reasons.push("Mode 0 € à avancer");
    }
    if (profile.budget !== undefined && requiredFunds > profile.budget) {
      reasons.push("Budget insuffisant");
    }
    if (
      profile.maxWaitDays !== undefined &&
      (campaign.delai_estime_jours_max === null ||
        campaign.delai_estime_jours_max > profile.maxWaitDays)
    ) {
      reasons.push("Délai de récupération trop long");
    }
    if (profile.householdExcluded && campaign.foyer_exclu) {
      reasons.push("Membre du foyer déjà inscrit");
    }
    if (profile.categories?.length &&
        !profile.categories.includes(campaign.categorie)) {
      reasons.push("Catégorie non sélectionnée");
    }
    if (
      profile.devices?.length &&
      campaign.appareils?.length &&
      !campaign.appareils.includes("tous") &&
      !profile.devices.some((device) => campaign.appareils.includes(device))
    ) {
      reasons.push("Appareil non compatible");
    }
    for (const exclusion of campaign.eligibilite?.exclusion ?? []) {
      if (profile.existingAccounts?.includes(exclusion.option)) {
        reasons.push(`Compte déjà utilisé: ${exclusion.option}`);
      }
    }
    if (campaign.categorie === "crypto" &&
        profile.answers?.cryptoOptIn !== true) {
      reasons.push("Avertissement crypto accepté requis");
    }
    if (!reasons.length) eligible.push(campaign);
    else exclusions[campaign.id] = reasons;
  }
  return { eligible, exclusions };
}
