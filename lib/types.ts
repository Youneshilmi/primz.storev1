export type CampaignStatus = "brouillon" | "brouillon_non_publiable" | "publiee" | "archivee";

export interface Campaign {
  id: string;
  slug: string;
  nom: string;
  entreprise: string;
  categorie: string;
  payout_badge?: string | null;
  accroche: string;
  description: string;
  gain_indicatif?: string;
  gain_brut_eur: number | null;
  gain_net_eur: number | null;
  gain_parrain_eur: number | null;
  mise_de_depart_eur: number | null;
  mise_recuperable: string;
  montant_recuperable_eur: number | null;
  frais_eventuels_eur: number;
  depenses_requises_eur: number;
  delai_estime_jours_min: number | null;
  delai_estime_jours_max: number | null;
  delai_versement_jours_min?: number | null;
  delai_versement_jours_max?: number | null;
  delai_de_blocage_jours?: number | null;
  duree_active_minutes: number | null;
  seuil_retrait_eur?: number | null;
  difficulte: number;
  score_facilite: number;
  appareils: string[];
  pays_eligibles: string[];
  age_min: number;
  foyer_exclu: boolean;
  lien_affiliation: string;
  code_parrainage: string;
  logo_url: string;
  statut_publication: CampaignStatus | string;
  date_debut: string | null;
  date_fin: string | null;
  derniere_verification_offre: string | null;
  quota_parrain_max: number | null;
  quota_utilise?: number;
  fiabilite_donnees: "bonne" | "moyenne" | "faible";
  regles_programme_verifiees: boolean;
  eligibilite: {
    inclusion: string[];
    exclusion: Array<{ question: string; option: string }>;
    autres_conditions: string[];
  };
  etapes: Array<{
    titre: string;
    description: string;
    astuce: string | null;
    avertissement: string | null;
  }>;
  avertissements: string[];
  points_a_confirmer: string[];
  sources: Array<{ titre: string; url: string; type: string; date_affichee: string | null }>;
  fiabilite_enquete: {
    retrait_teste: boolean;
  } | null;
  [key: string]: unknown;
}
